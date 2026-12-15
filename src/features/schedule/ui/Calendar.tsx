import type { LaneAction } from '../../comparison/model/use-week-lanes.ts';
import {
  memo,
  useMemo,
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  type RefObject,
  type CSSProperties,
} from 'react';
import { Popover } from 'unlikely-ui/popover';
import LessonPreview from './LessonPreview.tsx';
import { Skeleton } from 'unlikely-ui/skeleton';
import { ScrollArea } from 'unlikely-ui/scroll-area';
import type {
  GroupSchedule,
  Subgroup,
  ScheduleKind,
} from '../../../lib/types.ts';
import {
  scheduleKey,
  selectionKind,
  kindIcon,
  isGroup,
} from '../../../lib/schedule-ref.ts';
import {
  addDays,
  formatDay,
  omskToday,
  omskMinute,
  timeLabel,
} from '../../../lib/dates.ts';
import {
  compareDay,
  comparisonIssue,
  comparisonScope,
} from '../../../lib/domain.ts';
import { dayContent } from '../../../lib/day-content.ts';
import { useResourceInspector } from '../../resources/ResourceInspector.tsx';
import { chipColor, type GroupColors } from '../../../lib/colors.ts';
import { lessonBlocks, presentationKeys } from '../../../lib/lesson-layout.ts';
import { weekLayout, type WeekItem } from '../model/week-layout.ts';
import { personalLessons } from '../../../lib/current-lesson.ts';
import { useMinuteClock } from '../../../lib/use-minute-clock.ts';
import { calendarBounds } from '../model/calendar-bounds.ts';
import useCalendarNavigation from '../model/use-calendar-navigation.ts';
import LessonCard from './LessonCard.tsx';
import WeekOverview from './WeekOverview.tsx';
import DayEmpty from './DayEmpty.tsx';
import AutoHideScrollArea from '../../../shared/ui/AutoHideScrollArea.tsx';
import Icon from '../../../shared/ui/Icon.tsx';
import ComparisonHighlights, {
  type CalendarLayers,
} from './ComparisonHighlights.tsx';

interface CalendarProps {
  schedules: GroupSchedule[];
  colors: GroupColors;
  subgroupCatalog?: Record<number, Subgroup[]>;
  week: string;
  day: string;
  layers: CalendarLayers;
  loading: boolean;
  onDay: (day: string) => void;
  compact?: boolean;
  placeholder?: boolean;
  spotlightIds?: string[];
  hiddenKinds?: ScheduleKind[];
  vucOnly?: boolean;
  dayReveal?: number;
  orderedLanes?: boolean;
  personalGroup?: string;
  personalWeek: boolean;
  foldedKeys: string[];
  hiddenWeek: string[];
  laneAction: (key: string) => LaneAction | undefined;
  companionKey?: string;
}

function Calendar({
  schedules,
  colors,
  subgroupCatalog = {},
  week,
  day,
  layers,
  loading,
  onDay,
  compact = false,
  placeholder = false,
  spotlightIds = [],
  hiddenKinds = [],
  vucOnly = false,
  dayReveal = 0,
  orderedLanes = true,
  personalGroup,
  personalWeek,
  foldedKeys,
  hiddenWeek,
  laneAction,
  companionKey,
}: CalendarProps) {
  const {
    presentation: { label },
  } = useResourceInspector();
  const now = useMinuteClock();
  const overview = compact && !vucOnly;
  const today = omskToday(now);
  // Keep the accessible lesson descriptions tied to the correct date.
  const timingDate = overview ? today : day;
  const personal = useMemo(
    () =>
      personalLessons(schedules, personalGroup, hiddenKinds, timingDate, now),
    [schedules, personalGroup, hiddenKinds, timingDate, now],
  );
  const focusedGroup =
    personalWeek &&
    schedules.some(
      (row) =>
        scheduleKey(row.selection) === personalGroup &&
        !comparisonIssue(row, day),
    )
      ? personalGroup
      : undefined;
  const scroller = useRef<HTMLDivElement>(null);
  const headings = useRef<HTMLDivElement>(null);
  // The week owns horizontal scrolling, the document owns vertical scrolling.
  // Keep one grid so each date, its labels and cards always travel together.
  useLayoutEffect(() => {
    const head = headings.current;
    const grid = head?.parentElement;
    if (!head || !grid) return;
    const header = document.querySelector('.site-header');
    function pin() {
      const top = compact ? (header?.getBoundingClientRect().bottom ?? 0) : 0;
      const bounds = grid!.getBoundingClientRect();
      const y = Math.max(
        0,
        Math.min(top - bounds.top, bounds.height - head!.offsetHeight),
      );
      head!.style.transform = y ? `translateY(${y}px)` : '';
    }
    pin();
    window.addEventListener('scroll', pin, { passive: true });
    const observer = new ResizeObserver(pin);
    observer.observe(document.body);
    observer.observe(grid);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', pin);
    };
  }, [compact]);
  const focusedCard = useRef<HTMLElement | null>(null);
  function revealCard(card: HTMLElement) {
    const viewport = scroller.current;
    if (!viewport || !card.isConnected) return;
    const box = card.getBoundingClientRect();
    const bounds = viewport.getBoundingClientRect();
    const rail =
      viewport.querySelector('.time-rail')?.getBoundingClientRect().right ??
      bounds.left;
    if (box.left < rail + 3) viewport.scrollLeft += box.left - rail - 3;
    else if (box.right > bounds.right - 3)
      viewport.scrollLeft += box.right - bounds.right + 3;
  }
  const hasSnapshot = schedules.some((row) => row.snapshot);
  const viewportWidth = useCalendarNavigation(
    scroller,
    week,
    day,
    compact,
    dayReveal,
    !placeholder && hasSnapshot,
    focusedCard,
    orderedLanes,
    personalWeek || foldedKeys.length > 0 || hiddenWeek.length > 0,
    overview && !placeholder ? onDay : undefined,
  );
  const railWidth = compact ? 32 : 44;
  const scale = 0.72;
  const available = Math.max(0, viewportWidth - railWidth);
  const twoDates =
    schedules.length === 1 ||
    (focusedGroup && !companionKey && schedules.length === 2) ||
    available >= 704;
  const phoneWidth = overview ? available / (twoDates ? 2 : 1) : undefined;
  // Minute ticks update personal labels independently of the week's positions.
  const { start, end, calendarHeight, hours, layout, sources } = useMemo(() => {
    const dates = Array.from({ length: 7 }, (_, i) => addDays(week, i));
    const all = schedules.flatMap(
      (group) => group.snapshot?.data.lessons ?? [],
    );
    const { start, end } = calendarBounds(all, vucOnly);
    const calendarHeight = Math.max(
      (end - start) * scale,
      ...all.map(
        (lesson) =>
          (lesson.start - start) * scale +
          Math.max((lesson.end - lesson.start) * scale - 3, 18),
      ),
    );
    const hours = Array.from(
      { length: (end - start) / 60 + 1 },
      (_, i) => start + i * 60,
    );
    const shown = schedules.filter(
      (s) => !hiddenWeek.includes(scheduleKey(s.selection)),
    );
    const visible = shown.filter(
      (group) => !hiddenKinds.includes(selectionKind(group.selection)),
    );
    const selections = visible.map((group) => group.selection);
    const layout = dates.map((date) => {
      const blocks = lessonBlocks(shown, date);
      const scope = comparisonScope(schedules, date);
      return {
        date,
        empty: dayContent(schedules, date, hiddenKinds).knownEmpty,
        result: compareDay(schedules, date),
        scope,
        keys: presentationKeys(blocks),
        saved: scope.included.some(
          (group) => group.snapshot && (group.snapshot.stale || group.error),
        ),
        unavailable: visible.filter((group) => comparisonIssue(group, date)),
        events: weekLayout(
          blocks,
          selections,
          start,
          scale,
          orderedLanes,
          focusedGroup,
          phoneWidth,
          companionKey,
          foldedKeys,
        ),
      };
    });
    return {
      start,
      end,
      calendarHeight,
      hours,
      layout,
      sources: selections.map(scheduleKey),
    };
  }, [
    schedules,
    week,
    vucOnly,
    hiddenKinds,
    orderedLanes,
    focusedGroup,
    phoneWidth,
    companionKey,
    foldedKeys,
    hiddenWeek,
    scale,
  ]);
  const deferDistant = overview && typeof IntersectionObserver !== 'undefined';
  const nearby = useNearbyDays(scroller, week, deferDistant && hasSnapshot);
  const selectedIndex = layout.findIndex((column) => column.date === day);
  const minute = omskMinute(now);
  const clock =
    !vucOnly &&
    !placeholder &&
    day === today &&
    minute >= start &&
    minute < end;
  // Only move a repeated start to the common axis if its label fits there.
  const repeatedStarts = useMemo(() => {
    const ticks = new Set<number>();
    if (!vucOnly && orderedLanes)
      for (const column of layout) {
        const seen = new Set<number>();
        for (const item of column.events.occurrences) {
          if (item.rail) continue;
          const time = item.block.lesson.start;
          if (seen.has(time)) ticks.add(time);
          seen.add(time);
        }
      }
    return [...ticks].sort((a, b) => a - b);
  }, [layout, orderedLanes, vucOnly]);
  // A tick is top-aligned to the card, whereas the live time is centred.
  const firstBlocked = clock
    ? repeatedStarts.findIndex((tick) => (tick - minute) * scale + 6 > -16)
    : -1;
  const nextClear = clock
    ? repeatedStarts.findIndex((tick) => (tick - minute) * scale + 6 >= 16)
    : -1;
  const axisStarts = useMemo(() => {
    const result = new Set<number>();
    let last = -Infinity;
    for (const [index, tick] of repeatedStarts.entries()) {
      if (
        (tick - last) * scale < 16 ||
        (firstBlocked >= 0 &&
          index >= firstBlocked &&
          (nextClear < 0 || index < nextClear))
      )
        continue;
      result.add(tick);
      last = tick;
    }
    return result;
  }, [repeatedStarts, firstBlocked, nextClear, scale]);
  const saved = layout.find((column) => column.date === day)?.saved;
  const minima = layout.map((column) =>
    Math.max(column.events.width, phoneWidth ?? (compact ? available / 2 : 0)),
  );
  // The native touch scroller doesn't measure a custom thumb on every frame.
  // Keep the host elements stable across resize so a focused card stays mounted.
  const [nativeScroll] = useState(
    () => !vucOnly && matchMedia('(pointer: coarse)').matches,
  );
  const Root = nativeScroll ? 'div' : AutoHideScrollArea;
  const Viewport = nativeScroll ? 'div' : ScrollArea.Viewport;
  const Content = nativeScroll ? 'div' : ScrollArea.Content;
  return (
    <>
      {overview && (
        <WeekOverview
          columns={layout}
          sources={sources}
          colors={colors}
          start={start}
          end={end}
          day={day}
          today={today}
          loading={loading}
          disabled={placeholder}
          onDay={onDay}
        />
      )}
      <Root className="calendar-scroll">
        <Viewport
          ref={scroller}
          style={{
            overflowX: nativeScroll ? 'auto' : undefined,
            overflowY: 'hidden',
            height: 'auto',
            scrollSnapType: overview ? 'x mandatory' : undefined,
            scrollPaddingInlineStart: railWidth,
          }}
          onScroll={() => {
            const viewport = scroller.current;
            const card = focusedCard.current;
            if (!viewport || !card) return;
            const box = card.getBoundingClientRect();
            const bounds = viewport.getBoundingClientRect();
            if (box.right <= bounds.left || box.left >= bounds.right)
              focusedCard.current = null;
          }}
          onFocusCapture={(event) => {
            const card = event.target;
            if (
              !(card instanceof HTMLElement) ||
              !card.matches('.lesson-card,.friend-rail')
            )
              return;
            focusedCard.current = card;
            requestAnimationFrame(() => {
              const viewport = scroller.current;
              if (
                !viewport ||
                !card.isConnected ||
                document.activeElement !== card
              )
                return;
              revealCard(card);
            });
          }}
          className="week-scroll [overflow-anchor:none] [--rail-width:44px] compact:[--rail-width:32px]"
          tabIndex={0}
          role="region"
          aria-label="Недельное расписание. На узком экране прокручивается горизонтально."
          aria-busy={loading}
        >
          <Content className="pr-0">
            <div
              className="week-grid grid w-full"
              data-overview={overview ? '' : undefined}
              data-schedule-days
              style={
                {
                  '--hour-height': `${60 * scale}px`,
                  gridTemplateRows: `${overview ? 28 : 44}px auto ${calendarHeight}px`,
                  gridTemplateColumns: `${railWidth}px ${minima.map((minimum) => `minmax(${minimum}px,1fr)`).join(' ')}`,
                  minWidth:
                    railWidth +
                    minima.reduce((sum, minimum) => sum + minimum, 0),
                } as CSSProperties
              }
            >
              <div
                ref={headings}
                className="week-head relative z-[5] col-span-full row-span-2 grid grid-cols-subgrid grid-rows-subgrid bg-u-surface"
              >
                <div className="time-header sticky left-0 z-[5] border-b border-(--u-line-soft) bg-u-surface" />
                {layout.map(
                  ({ date, scope, unavailable, result, saved }, index) => (
                    <button
                      type="button"
                      key={date}
                      className={`day-heading border-0 border-r border-b border-(--u-line-soft) text-left text-sm font-bold capitalize compact:text-[13px] ${!placeholder && day === date ? 'selected bg-(--u-selection) text-(--u-selection-ink) shadow-[inset_0_0_0_1.5px_var(--u-selection-border)]' : 'bg-transparent'}`}
                      data-schedule-day={date}
                      tabIndex={overview ? -1 : undefined}
                      disabled={placeholder}
                      aria-pressed={!placeholder && day === date}
                      aria-label={`${formatDay(date, {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                      })}${scope.excluded.length ? `. Частичное сравнение: ${scope.included.length} из ${scope.included.length + scope.excluded.length}. Не учтены: ${scope.excluded.map((group) => label(group.selection)).join(', ')}` : ''}${unavailable.length ? `. Нет подтверждённых данных: ${unavailable.map((group) => label(group.selection)).join(', ')}` : ''}`}
                      title={
                        scope.excluded.length
                          ? `Частичное сравнение. Не учтены: ${scope.excluded.map((group) => label(group.selection)).join(', ')}`
                          : undefined
                      }
                      onClick={() => onDay(date)}
                    >
                      {placeholder ? (
                        <Skeleton className="day-label-placeholder mx-auto h-3.5 w-12 min-h-0" />
                      ) : (
                        <span className="sticky left-[calc(var(--rail-width)+8px)] inline-block px-2">
                          <span>
                            {formatDay(date, {
                              weekday:
                                overview && minima[index] >= 260
                                  ? 'long'
                                  : 'short',
                            })}
                          </span>
                          {overview && minima[index] >= 260 ? ', ' : ' '}
                          {Number(date.slice(8))}
                          {layers.presence &&
                            !vucOnly &&
                            !saved &&
                            result.complete &&
                            (!overview || !unavailable.length) &&
                            result.presence.map((range) => (
                              <span
                                key={range.start}
                                className="ml-2 inline-block border-l-2 border-campus-presence-border pl-1 text-[10px] font-medium tabular-nums normal-case compact:text-[11px]"
                                title="В вузе вместе по расписанию"
                              >
                                <span
                                  className={
                                    overview && minima[index] >= 260
                                      ? 'text-[11px]'
                                      : 'sr-only'
                                  }
                                >
                                  В вузе вместе{' '}
                                </span>
                                {timeLabel(range.start)}–{timeLabel(range.end)}
                              </span>
                            ))}
                          {overview && unavailable.length && hasSnapshot ? (
                            <span className="ml-2 inline-block max-w-36 truncate align-bottom text-[11px] font-normal normal-case">
                              {unavailable.some((row) => row.loading)
                                ? `Загружено ${sources.length - unavailable.length}/${sources.length}`
                                : unavailable.length === 1 &&
                                    minima[index] >= 300
                                  ? `Нет данных · ${label(unavailable[0].selection)}`
                                  : `Нет данных · ${unavailable.length}/${sources.length}`}
                            </span>
                          ) : (
                            scope.excluded.length > 0 &&
                            !(loading && !hasSnapshot) && (
                              <span
                                className="ml-1 text-[11px] font-normal"
                                aria-label="Частичное сравнение"
                              >
                                · {scope.included.length}/
                                {scope.included.length + scope.excluded.length}
                              </span>
                            )
                          )}
                        </span>
                      )}
                    </button>
                  ),
                )}
                <div className="time-header sticky left-0 z-[5] border-b border-u-line-soft bg-u-surface" />
                {layout.map((column, index) => (
                  <div
                    key={column.date}
                    className="week-source-status grid border-r border-u-line-soft"
                    style={{
                      gridTemplateColumns: `${minima[index]}px`,
                    }}
                  >
                    {!vucOnly && column.events.lanes.length > 0 && (
                      <div className="relative h-7">
                        {column.events.lanes.map(
                          ({ member, left, width }, index) => {
                            const key = scheduleKey(member);
                            const color = chipColor(colors[key] ?? 0);
                            const toggle = placeholder
                              ? undefined
                              : laneAction(key)?.toggleFold;
                            const hint = !toggle
                              ? label(member)
                              : width < 44
                                ? 'Развернуть ' + label(member)
                                : 'Свернуть ' + label(member) + ' в полоску';
                            return (
                              <button
                                type="button"
                                disabled={!toggle}
                                onClick={toggle}
                                key={
                                  key +
                                  '-' +
                                  column.events.lanes
                                    .slice(0, index)
                                    .filter((l) => l.member === member).length
                                }
                                title={hint}
                                aria-label={hint}
                                className="absolute inset-y-0 flex min-w-0 items-center justify-center gap-1 border-0 border-b-2 p-0 text-[11px] font-semibold text-u-ink enabled:cursor-pointer enabled:hover:brightness-110 focus-visible:outline-2 focus-visible:-outline-offset-2"
                                style={{
                                  left,
                                  width,
                                  borderColor: color,
                                  backgroundColor: `color-mix(in srgb,${color} 12%,var(--u-surface))`,
                                }}
                              >
                                {width >= 44 && !isGroup(member) && (
                                  <Icon
                                    name={kindIcon(selectionKind(member))}
                                    size={12}
                                  />
                                )}
                                <span className="truncate">
                                  {width < 44
                                    ? sources.indexOf(key) + 1
                                    : label(member)}
                                </span>
                                {toggle && width >= 44 && (
                                  <Icon name="fold" size={13} />
                                )}
                              </button>
                            );
                          },
                        )}
                      </div>
                    )}
                    {!overview &&
                      column.unavailable.length > 0 &&
                      !(loading && !hasSnapshot) && (
                        <p
                          className="m-0 px-2 py-1 text-[10px] leading-4 text-u-muted"
                          role="status"
                          title={`Нет подтверждённых данных: ${column.unavailable.map((group) => label(group.selection)).join(', ')}`}
                        >
                          Нет данных: {column.unavailable.length}/
                          {sources.length}
                          <span className="sr-only">
                            {' '}
                            ·{' '}
                            {column.unavailable
                              .map((group) => label(group.selection))
                              .join(', ')}
                          </span>
                        </p>
                      )}
                  </div>
                ))}
              </div>
              <div className="time-rail sticky left-0 z-[4] bg-u-surface">
                {[...axisStarts].map((tick) => (
                  <time
                    key={tick}
                    className="absolute right-0.5 text-[10px] leading-3 font-bold tabular-nums"
                    style={{ top: (tick - start) * scale }}
                  >
                    {timeLabel(tick)}
                  </time>
                ))}
                {hours.map((hour) => (
                  <span
                    key={hour}
                    className="absolute right-1.5 -translate-y-1/2 text-[10px] leading-none tabular-nums first-of-type:translate-y-0.5 last-of-type:-translate-y-full"
                    style={{
                      top: (hour - start) * scale,
                      opacity:
                        (clock && Math.abs(hour - minute) * scale < 15) ||
                        [...axisStarts].some(
                          (tick) => Math.abs((hour - tick) * scale - 6) < 15,
                        )
                          ? 0
                          : undefined,
                    }}
                  >
                    <span className="compact:hidden">{timeLabel(hour)}</span>
                    <span className="hidden compact:inline" aria-hidden="true">
                      {String(hour / 60).padStart(2, '0')}
                    </span>
                    <span className="sr-only hidden compact:inline">
                      {timeLabel(hour)}
                    </span>
                  </span>
                ))}
                {clock && (
                  <time
                    aria-label={`Сейчас в Омске ${timeLabel(minute)}`}
                    className="absolute left-0 w-full -translate-y-1/2 rounded-r bg-u-accent text-center text-[10px] leading-4 font-bold text-u-accent-ink tabular-nums"
                    style={{
                      top: Math.max(
                        8,
                        Math.min(calendarHeight - 8, (minute - start) * scale),
                      ),
                    }}
                  >
                    {timeLabel(minute)}
                  </time>
                )}
              </div>
              {layout.map((column, index) => {
                const active =
                  !deferDistant ||
                  column.date === day ||
                  (twoDates &&
                    index === (selectedIndex === 6 ? 5 : selectedIndex + 1)) ||
                  nearby.has(column.date);
                return (
                  <div
                    key={column.date}
                    data-calendar-date={column.date}
                    style={{ scrollSnapAlign: overview ? 'start' : undefined }}
                    className={`day-column relative border-r border-(--u-line-soft) bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_calc(var(--hour-height)-1px),var(--u-line-soft)_calc(var(--hour-height)-1px),var(--u-line-soft)_var(--hour-height))] ${!placeholder && column.date === day ? 'chosen bg-u-raised shadow-[inset_1px_0_var(--u-selection-border),inset_-1px_0_var(--u-selection-border)]' : ''}`}
                  >
                    {loading && !hasSnapshot ? (
                      <div
                        className="calendar-skeleton absolute inset-0"
                        aria-hidden="true"
                      >
                        {(placeholder ? [] : [0, 1, 2]).map((index) => (
                          <Skeleton
                            key={index}
                            className="absolute"
                            style={{
                              top: (45 + index * 180) * scale,
                              height: (index === 1 ? 150 : 95) * scale,
                              left: `${index % 2 ? 18 : 6}%`,
                              right: '6%',
                            }}
                          />
                        ))}
                      </div>
                    ) : active ? (
                      <>
                        <ComparisonHighlights
                          result={column.result}
                          layers={layers}
                          saved={column.saved}
                          start={start}
                          scale={scale}
                        />
                        <WeekLessons
                          items={column.events.occurrences}
                          headed={!vucOnly && column.events.lanes.length > 0}
                          axisStarts={axisStarts}
                          keys={column.keys}
                          colors={colors}
                          subgroupCatalog={subgroupCatalog}
                          spotlightIds={spotlightIds}
                          hiddenKinds={hiddenKinds}
                          personal={
                            column.date === timingDate ? personal : undefined
                          }
                        />
                        {!column.events.occurrences.length && (
                          <div className="empty-column absolute inset-0 flex flex-col items-center justify-center gap-3 p-2.5 text-center text-xs text-u-muted">
                            <span>
                              <DayEmpty
                                hiddenKeys={hiddenWeek}
                                schedules={schedules}
                                day={column.date}
                                hiddenKinds={hiddenKinds}
                              />
                            </span>
                            {column.empty && (
                              <img
                                src="/assets/planet.webp"
                                alt=""
                                width="52"
                                height="52"
                                className="opacity-55 in-[[data-appearance=dark]]:invert"
                              />
                            )}
                          </div>
                        )}
                      </>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </Content>
        </Viewport>
        {!nativeScroll && (
          <ScrollArea.Scrollbar orientation="horizontal" className="z-[6]" />
        )}
      </Root>
      {(layers.presence || layers.free) &&
        layout.some(({ scope }) => scope.included.length >= 2) && (
          <p className="calendar-hint m-0 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-(--u-line-soft) px-3 py-2 text-[11px] leading-4 text-u-muted">
            {(['presence', 'free'] as const).map(
              (layer) =>
                layers[layer] && (
                  <span
                    key={layer}
                    className="mode-legend inline-flex items-center gap-1.5"
                  >
                    <span
                      className={`calendar-layer-icon ${saved ? 'border-b border-dashed' : ''}`}
                      data-layer={layer}
                    >
                      <Icon name={layer} size={14} />
                    </span>
                    {layer === 'presence' ? 'В вузе' : 'Общие окна'}
                  </span>
                ),
            )}
          </p>
        )}
    </>
  );
}

export default memo(Calendar);

// Keep every date's geometry and keyboard target in the grid. Mount interactive
// lessons shortly before their column comes into view, then retain them so a
// return swipe never replays their entrance or drops an open popover.
function useNearbyDays(
  ref: RefObject<HTMLDivElement | null>,
  week: string,
  enabled: boolean,
) {
  const [visited, setVisited] = useState<{ week: string; dates: Set<string> }>({
    week,
    dates: new Set(),
  });
  useEffect(() => {
    const root = ref.current;
    if (!enabled || !root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const dates = entries
          .filter((entry) => entry.isIntersecting)
          .map(({ target }) => {
            observer.unobserve(target);
            return (target as HTMLElement).dataset.calendarDate!;
          });
        if (!dates.length) return;
        setVisited((old) => ({
          week,
          dates: new Set([...(old.week === week ? old.dates : []), ...dates]),
        }));
      },
      { root, rootMargin: '0px 55%' },
    );
    root
      .querySelectorAll('[data-calendar-date]')
      .forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [ref, week, enabled]);
  return visited.dates;
}

const WeekLessons = memo(function WeekLessons({
  items,
  headed,
  axisStarts,
  keys,
  colors,
  subgroupCatalog,
  spotlightIds,
  hiddenKinds,
  personal,
}: {
  items: WeekItem[];
  headed: boolean;
  axisStarts: Set<number>;
  keys: Map<string, string>;
  colors: GroupColors;
  subgroupCatalog: Record<number, Subgroup[]>;
  spotlightIds: string[];
  hiddenKinds: ScheduleKind[];
  personal: ReturnType<typeof personalLessons>;
}) {
  const {
    presentation: { label, orderedMembers },
  } = useResourceInspector();
  return items.map(
    ({ block, top, height, left, member, display, rail, width }) => {
      const key = keys.get(block.identity)!;
      const { lesson } = block;
      if (display === 'rail') {
        const names = orderedMembers(block.members)
          .map((m) => (m.kind === 'lecturer' ? 'Преп. ' + label(m) : label(m)))
          .join(', ');
        const name = `${names} · ${timeLabel(lesson.start)}–${timeLabel(lesson.end)} · ${lesson.subject}${block.staleMembers.length ? ' · сохранённые данные' : ''} · подробности занятия`;
        return (
          <Popover.Root key={key}>
            <Popover.Trigger
              render={<button type="button" aria-label={name} />}
              className="friend-rail pointer-events-none absolute z-[2] flex cursor-pointer rounded-sm border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-u-ink motion-safe:animate-lesson-appear"
              style={{
                top,
                height,
                width,
                right: rail.right,
              }}
            >
              {rail.slots.map((slot, index) =>
                slot ? (
                  <span
                    key={scheduleKey(slot)}
                    className="pointer-events-auto flex h-full flex-1 justify-center hover:brightness-125"
                  >
                    <span
                      className={`block h-full w-[78%] max-w-4 rounded-sm border border-u-line ${rail.slots[index - 1] ? 'mr-auto rounded-l-none border-l-0' : ''} ${rail.slots[index + 1] ? 'ml-auto rounded-r-none border-r-0' : ''} ${lesson.remote ? 'border-dashed' : ''} ${block.staleMembers.length ? 'opacity-60' : ''}`}
                      style={{
                        backgroundColor: chipColor(
                          colors[scheduleKey(slot)] ?? 0,
                        ),
                      }}
                    >
                      {block.members.some((m) => m.kind === 'lecturer') && (
                        <span className="flex justify-center text-(--u-category-ink)">
                          <Icon name="teacher" size={13} />
                        </span>
                      )}
                      {block.staleMembers.length > 0 && (
                        <Icon name="clock" size={10} />
                      )}
                    </span>
                  </span>
                ) : (
                  <span key={index} className="flex-1" />
                ),
              )}
            </Popover.Trigger>
            <LessonPreview
              entry={block}
              groups={names}
              parallel={block.parallel}
            />
          </Popover.Root>
        );
      }
      return (
        <LessonCard
          key={key}
          eventKey={key}
          timing={personal?.label(block.memberLessons)}
          block={block}
          colors={colors}
          subgroupCatalog={subgroupCatalog}
          spotlightIds={spotlightIds}
          hiddenKinds={hiddenKinds}
          presentationOwner={member}
          headed={headed}
          axisStart={axisStarts.has(lesson.start)}
          compact
          style={{ top, height, left, width }}
        />
      );
    },
  );
});
