import { useRef, type CSSProperties } from 'react';
import { Skeleton } from 'unlikely-ui/skeleton';
import { ScrollArea } from 'unlikely-ui/scroll-area';
import type {
  GroupSchedule,
  Subgroup,
  ScheduleKind,
} from '../../../lib/types.ts';
import { scheduleKey, selectionKind } from '../../../lib/schedule-ref.ts';
import { addDays, formatDay, timeLabel } from '../../../lib/dates.ts';
import {
  compareDay,
  comparisonIssue,
  comparisonScope,
} from '../../../lib/domain.ts';
import { dayContent } from '../../../lib/day-content.ts';
import { scheduleLabels } from '../../../lib/selection-labels.ts';
import { chipColor, type GroupColors } from '../../../lib/colors.ts';
import { lessonBlocks, presentationKeys } from '../../../lib/lesson-layout.ts';
import { weekLayout } from '../model/week-layout.ts';
import { personalLessons } from '../../../lib/current-lesson.ts';
import { useMinuteClock } from '../../../lib/use-minute-clock.ts';
import { calendarBounds } from '../model/calendar-bounds.ts';
import useCalendarNavigation from '../model/use-calendar-navigation.ts';
import LessonCard from './LessonCard.tsx';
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
  singleDay?: boolean;
  compact?: boolean;
  placeholder?: boolean;
  spotlightIds?: string[];
  hiddenKinds?: ScheduleKind[];
  vucOnly?: boolean;
  dayReveal?: number;
  orderedLanes?: boolean;
  personalGroup?: string;
  personalWeek: boolean;
  onExpand: (day: string) => void;
}

export default function Calendar({
  schedules,
  colors,
  subgroupCatalog = {},
  week,
  day,
  layers,
  loading,
  onDay,
  singleDay = false,
  compact = false,
  placeholder = false,
  spotlightIds = [],
  hiddenKinds = [],
  vucOnly = false,
  dayReveal = 0,
  orderedLanes = true,
  personalGroup,
  personalWeek,
  onExpand,
}: CalendarProps) {
  const label = scheduleLabels(schedules);
  const now = useMinuteClock();
  const personal = personalLessons(
    schedules,
    personalGroup,
    hiddenKinds,
    day,
    now,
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
  const viewportWidth = useCalendarNavigation(
    scroller,
    week,
    day,
    singleDay,
    compact,
    dayReveal,
    !placeholder && schedules.some((group) => group.snapshot),
    focusedCard,
    orderedLanes,
    personalWeek,
  );
  const dates = singleDay
    ? [day]
    : Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const scale = singleDay ? 0.65 : 0.72;
  const all = schedules.flatMap((group) => group.snapshot?.data.lessons ?? []);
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
  const { included } = comparisonScope(schedules, day);
  const saved = included.some(
    (group) => group.snapshot && (group.snapshot.stale || group.error),
  );
  const hasSnapshot = schedules.some((group) => group.snapshot);
  const visible = schedules.filter(
    (group) => !hiddenKinds.includes(selectionKind(group.selection)),
  );
  const layout = dates.map((date) => {
    const blocks = lessonBlocks(schedules, date);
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
        visible.map((group) => group.selection),
        start,
        scale,
        orderedLanes,
        focusedGroup,
        compact,
      ),
    };
  });
  const railWidth = compact ? 32 : 44;
  const minima = layout.map((column) =>
    Math.max(
      column.events.width,
      compact && !singleDay ? Math.max(0, (viewportWidth - railWidth) / 2) : 0,
    ),
  );
  return (
    <>
      <AutoHideScrollArea className="calendar-scroll">
        <ScrollArea.Viewport
          ref={scroller}
          style={{ overflowY: 'hidden', height: 'auto' }}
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
            if (!(card instanceof HTMLElement) || !card.matches('.lesson-card'))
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
          className={`week-scroll [overflow-anchor:none] [--rail-width:44px] compact:[--rail-width:32px] ${singleDay ? 'day-view [--day-base:0px]' : '[--day-base:80px] compact:[--day-base:calc((100vw-60px)/2)]'}`}
          tabIndex={0}
          role="region"
          aria-label={
            singleDay
              ? `Расписание на ${formatDay(day, { day: 'numeric', month: 'long' })}. Время слева. Каждая общая пара показана один раз с её участниками.`
              : 'Недельное расписание. На узком экране прокручивается горизонтально.'
          }
          aria-busy={loading}
        >
          <ScrollArea.Content className="pr-0">
            <div
              className="week-grid grid w-full"
              data-schedule-days
              style={
                {
                  '--calendar-height': `${calendarHeight}px`,
                  '--hour-height': `${60 * scale}px`,
                  gridTemplateRows: `${singleDay ? '' : '44px '}auto ${calendarHeight}px`,
                  gridTemplateColumns: `${railWidth}px ${minima.map((minimum) => `minmax(${minimum}px,1fr)`).join(' ')}`,
                  minWidth:
                    railWidth +
                    minima.reduce((sum, minimum) => sum + minimum, 0),
                } as CSSProperties
              }
            >
              {!singleDay && (
                <>
                  <div className="time-header sticky left-0 z-[5] border-b border-(--u-line-soft) bg-u-surface" />
                  {layout.map(({ date, scope, unavailable, result, saved }) => (
                    <button
                      type="button"
                      key={date}
                      className={`day-heading border-0 border-r border-b border-(--u-line-soft) text-left text-sm font-bold capitalize compact:text-[13px] ${!placeholder && day === date ? 'selected bg-(--u-selection) text-(--u-selection-ink) shadow-[inset_0_0_0_1.5px_var(--u-selection-border)]' : 'bg-transparent'}`}
                      data-schedule-day={date}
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
                          <span>{formatDay(date, { weekday: 'short' })}</span>{' '}
                          {Number(date.slice(8))}
                          {layers.presence &&
                            !vucOnly &&
                            !saved &&
                            result.complete &&
                            result.presence.map((range) => (
                              <span
                                key={range.start}
                                className="ml-2 inline-block border-l-2 border-campus-presence-border pl-1 text-[10px] font-medium tabular-nums normal-case"
                                title="В вузе вместе по расписанию"
                              >
                                <span className="sr-only">В вузе вместе </span>
                                {timeLabel(range.start)}–{timeLabel(range.end)}
                              </span>
                            ))}
                          {scope.excluded.length > 0 &&
                            !(loading && !hasSnapshot) && (
                              <span
                                className="ml-1 text-[11px] font-normal"
                                aria-label="Частичное сравнение"
                              >
                                · {scope.included.length}/
                                {scope.included.length + scope.excluded.length}
                              </span>
                            )}
                        </span>
                      )}
                    </button>
                  ))}
                </>
              )}
              <div className="time-header sticky left-0 z-[5] border-b border-u-line-soft bg-u-surface" />
              {layout.map((column) => (
                <div
                  key={column.date}
                  className="week-source-status grid border-r border-u-line-soft"
                  style={{
                    gridTemplateColumns: `${minima[layout.indexOf(column)]}px`,
                  }}
                >
                  {column.unavailable.length > 0 &&
                    !(loading && !hasSnapshot) && (
                      <p
                        className="m-0 px-2 py-1 text-[10px] leading-4 text-u-muted"
                        role="status"
                        title={`Нет подтверждённых данных: ${column.unavailable.map((group) => label(group.selection)).join(', ')}`}
                      >
                        Нет данных: {column.unavailable.length}/{visible.length}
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
              <div className="time-rail sticky left-0 z-[4] bg-u-surface">
                {hours.map((hour) => (
                  <span
                    key={hour}
                    className="absolute right-1.5 -translate-y-1/2 text-[10px] leading-none tabular-nums first:translate-y-0.5 last:-translate-y-full"
                    style={{ top: (hour - start) * scale }}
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
              </div>
              {layout.map((column) => {
                return (
                  <div
                    key={column.date}
                    data-calendar-date={column.date}
                    className={`day-column relative border-r border-(--u-line-soft) bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_calc(var(--hour-height)-1px),var(--u-line-soft)_calc(var(--hour-height)-1px),var(--u-line-soft)_var(--hour-height))] ${!placeholder && !singleDay && column.date === day ? 'chosen bg-u-raised shadow-[inset_1px_0_var(--u-selection-border),inset_-1px_0_var(--u-selection-border)]' : ''}`}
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
                    ) : (
                      <>
                        <ComparisonHighlights
                          result={column.result}
                          layers={layers}
                          saved={column.saved}
                          start={start}
                          scale={scale}
                        />
                        {column.events.occurrences.map(
                          ({
                            block,
                            top,
                            height,
                            left,
                            member,
                            display,
                            rail,
                            width,
                          }) => {
                            const key = column.keys.get(block.identity)!;
                            const { lesson } = block;
                            if (display === 'rail') {
                              const name = `${block.members.map(label).join(', ')} · ${timeLabel(lesson.start)}–${timeLabel(lesson.end)} · ${lesson.subject}${block.staleMembers.length ? ' · сохранённые данные' : ''} · раскрыть расписания`;
                              return (
                                <button
                                  key={key}
                                  type="button"
                                  className="friend-rail pointer-events-none absolute z-[2] flex cursor-pointer rounded-sm border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-u-ink motion-safe:animate-lesson-appear"
                                  style={{
                                    top,
                                    height,
                                    width,
                                    right: rail.right,
                                  }}
                                  title={name}
                                  aria-label={name}
                                  onClick={() => {
                                    const region = scroller.current;
                                    onExpand(column.date);
                                    requestAnimationFrame(() => {
                                      region
                                        ?.querySelector<HTMLElement>(
                                          `[data-calendar-date="${column.date}"] [data-event-key="${CSS.escape(key)}"] .lesson-card`,
                                        )
                                        ?.focus({ preventScroll: true });
                                    });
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
                                          {block.staleMembers.length > 0 && (
                                            <Icon name="clock" size={10} />
                                          )}
                                        </span>
                                      </span>
                                    ) : (
                                      <span key={index} className="flex-1" />
                                    ),
                                  )}
                                </button>
                              );
                            }
                            return (
                              <LessonCard
                                key={key}
                                eventKey={key}
                                timing={personal?.label(block.memberLessons)}
                                row={display === 'card' ? undefined : display}
                                block={block}
                                colors={colors}
                                subgroupCatalog={subgroupCatalog}
                                spotlightIds={spotlightIds}
                                hiddenKinds={hiddenKinds}
                                presentationOwner={member}
                                compact
                                style={{ top, height, left, width }}
                              />
                            );
                          },
                        )}
                        {!column.events.occurrences.length && (
                          <div className="empty-column absolute inset-0 flex flex-col items-center justify-center gap-3 p-2.5 text-center text-xs text-u-muted">
                            <span>
                              <DayEmpty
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
                    )}
                  </div>
                );
              })}
            </div>
          </ScrollArea.Content>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar orientation="horizontal" className="z-[6]" />
      </AutoHideScrollArea>
      {(layers.presence || layers.free) &&
        (singleDay
          ? included.length >= 2
          : layout.some(({ scope }) => scope.included.length >= 2)) && (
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
