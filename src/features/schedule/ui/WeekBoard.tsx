import { remaining } from '../../../lib/planner.ts';
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  addDays,
  formatDay,
  omskMinute,
  omskToday,
} from '../../../lib/dates.ts';
import {
  compareDay,
  comparisonIssue,
  comparisonScope,
  lessonsFor,
} from '../../../lib/domain.ts';
import { chipColor, type GroupColors } from '../../../lib/colors.ts';
import { lessonBlocks, presentationKeys } from '../../../lib/lesson-layout.ts';
import { isMilitaryPreparation } from '../../../lib/lesson-kind.ts';
import { scheduleKey, selectionKind } from '../../../lib/schedule-ref.ts';
import { useDisplayFlag } from '../../../lib/use-display-flag.ts';
import { useMinuteClock } from '../../../lib/use-minute-clock.ts';
import { personalLessons } from '../../../lib/current-lesson.ts';
import type {
  GroupSchedule,
  ScheduleKind,
  Selection,
  Subgroup,
} from '../../../lib/types.ts';
import Icon from '../../../shared/ui/Icon.tsx';
import Sheet from '../../../shared/ui/Sheet.tsx';
import { calendarBounds } from '../model/calendar-bounds.ts';
import { axisLabels } from '../model/vertical-layout.ts';
import {
  boardLayout,
  boardCells,
  shownColumns,
  changeColumns,
  reorderColumns,
  type BoardCell,
  type ColumnChoice,
  type ColumnChange,
} from '../model/week-board.ts';
import { useColumnOrder, type MoveColumn } from '../model/use-column-order.ts';
import { useBoardMotion } from '../model/use-board-motion.ts';
import SevenDays from './SevenDays.tsx';
import WeekOverview from './WeekOverview.tsx';
import TimeRail from './TimeRail.tsx';
import LessonCard from './LessonCard.tsx';
import BoardFace from './BoardFace.tsx';
import ComparisonHighlights, {
  type CalendarLayers,
} from './ComparisonHighlights.tsx';
import {
  WeekColumns,
  ColumnHeading,
  dayStatus,
  type HeadingActions,
} from './WeekColumns.tsx';

interface Props {
  schedules: GroupSchedule[];
  colors: GroupColors;
  subgroupCatalog: Record<number, Subgroup[]>;
  week: string;
  day: string;
  onDay: (day: string) => void;
  openDay?: (date: string, key?: string) => void;
  dayReveal: number;
  layers: CalendarLayers;
  plan: ReactNode;
  minimum: number;
  hiddenKinds: ScheduleKind[];
  actions: HeadingActions;
  choice: ColumnChoice;
  onChoice: (choice: ColumnChoice) => void;
  onUnpin: (key: string) => void;
  onReorder: (groups: Selection[]) => void;
  summary: ReactNode;
  mobile: boolean;
  loading: boolean;
  mode: string;
}

const scale = 0.72;
export default function WeekBoard({
  schedules,
  colors,
  subgroupCatalog,
  week,
  day,
  onDay,
  openDay,
  dayReveal,
  layers,
  plan,
  minimum,
  hiddenKinds,
  actions,
  choice,
  onChoice,
  onUnpin,
  onReorder,
  summary,
  mobile,
  loading,
  mode,
}: Props) {
  const now = useMinuteClock(),
    today = omskToday(now);
  const root = useRef<HTMLDivElement>(null),
    scroll = useRef<HTMLDivElement>(null),
    heads = useRef<HTMLDivElement>(null);
  const columnsButton = useRef<HTMLButtonElement>(null),
    lastTrigger = useRef<HTMLElement | null>(null);
  const [width, setWidth] = useState(0);
  const [panel, setPanel] = useState<boolean>();
  const [sheet, setSheet] = useState<'columns' | 'summary'>();
  const [dense, setDense] = useDisplayFlag('campus-four-across', false);
  const [offset, setOffset] = useState(0);
  const [lastFold, setLastFold] = useState<string>();
  const reveal = useRef<string | null>(null);
  const swipe = useRef<{ clientX: number; clientY: number } | null>(null);
  const rows = useMemo(
    () =>
      schedules.filter(
        (row) => !hiddenKinds.includes(selectionKind(row.selection)),
      ),
    [schedules, hiddenKinds],
  );
  const byKey = new Map(rows.map((row) => [scheduleKey(row.selection), row]));
  const keys = [...byKey.keys()];
  const shown = useMemo(
    () =>
      shownColumns(
        rows.map((r) => r.selection),
        choice,
        actions.personal,
      ),
    [rows, choice, actions.personal],
  );
  const { visible, pinned } = shown;
  const pin = pinned && scheduleKey(pinned);
  const many = rows.length > 1;
  const weekly = !!openDay;
  const compactWeek = weekly && width < 780;
  const grouped = compactWeek && visible.length > 3;
  const legend = grouped ? visible.slice(0, 3) : visible;
  const wide = !weekly && width >= 950 && many;
  const docked = wide && (panel ?? rows.length >= 3);
  const side = docked ? Math.min(446, Math.round(width * 0.3125)) : 0;
  const { start, end, days } = useMemo(() => {
    const bounds = calendarBounds(schedules.flatMap(lessonsFor));
    return {
      ...bounds,
      days: Array.from({ length: 7 }, (_, i) => {
        const date = addDays(week, i);
        const blocks = lessonBlocks(schedules, date);
        const unavailable = schedules.filter((s) => comparisonIssue(s, date));
        return {
          date,
          blocks,
          events: { occurrences: blocks.map((block) => ({ block })) },
          unavailable,
          empty: !blocks.length && !unavailable.length,
          saved: schedules.some(
            (s) => s.snapshot && (s.error || s.snapshot.stale),
          ),
        };
      }),
    };
  }, [schedules, week]);
  const selected = days.find((d) => d.date === day) ?? days[0];
  const blocks = selected.blocks;
  const layout = useMemo(
    () => boardLayout(weekly ? [] : blocks, visible, start, scale),
    [blocks, visible, start, weekly],
  );
  const ids = useMemo(() => presentationKeys(blocks), [blocks]);
  const space = Math.max(1, width - side);
  const narrow = space < 620;
  const rail = narrow ? 43 : 52,
    gap = narrow ? 3 : 6,
    edge = narrow ? 6 : 10;
  const available = space - rail - edge + gap;
  function fittingColumns(compact: boolean) {
    const minimum = compact ? (narrow ? 76 : 99) : narrow ? 88 : 139;
    const max = narrow ? (compact ? 4 : 3) : compact ? 12 : 6;
    return Math.max(
      1,
      Math.min(layout.slots, max, Math.floor(available / (minimum + gap))),
    );
  }
  const capacity = fittingColumns(dense);
  const pitch = weekly
    ? Math.min(
        175,
        Math.max(
          compactWeek ? 76 : 116,
          (available - (grouped ? 47 : 0)) / Math.max(1, legend.length),
        ),
      )
    : Math.max(76 + gap, available / capacity);
  const last = Math.max(0, layout.slots - capacity);
  const frozen =
    !weekly && pin && last && layout.lanes[0].span < capacity
      ? layout.lanes[0].span
      : 0;
  const cells = useMemo(() => boardCells(layout, frozen), [layout, frozen]);
  const height = Math.max(
    (end - start) * scale,
    ...cells.map((c) => c.top + c.height),
  );
  const minute = omskMinute(now);
  const clock =
    day === today && minute >= start && minute < end ? minute : undefined;
  const ticks = axisLabels(
    [cells.map((c) => c.block.lesson.start)],
    0,
    scale,
    clock,
  );
  const personal = personalLessons(
    schedules,
    schedules.length === 1 ? undefined : actions.personal,
    hiddenKinds,
    day,
    now,
  );
  const scope = comparisonScope(schedules, day);
  const eligible = schedules.length - scope.overlays.length;
  const result = compareDay(schedules, day);
  const saved = scope.included.some(
    (r) => r.snapshot && (r.error || r.snapshot.stale),
  );
  const comeback = rows.find(
    (row) =>
      scheduleKey(row.selection) === lastFold &&
      !visible.includes(row.selection),
  );
  const currentOffset = Math.min(offset, last);
  useLayoutEffect(() => {
    const el = root.current!;
    function measure() {
      setWidth(el.clientWidth);
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (wide && sheet === 'columns') {
      setPanel(true);
      setSheet(undefined);
    }
  }, [wide, sheet]);
  useLayoutEffect(() => {
    if (heads.current) heads.current.scrollLeft = 0;
  }, [weekly]);
  useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollLeft = 0;
    setOffset(0);
  }, [day, dayReveal, weekly]);
  useLayoutEffect(() => {
    const scroller = scroll.current;
    if (!scroller) {
      if (weekly && reveal.current !== null) {
        const target = heads.current?.querySelector<HTMLElement>(
          '[data-sort-key="' + reveal.current + '"]',
        );
        if (target)
          target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        else if (heads.current) heads.current.scrollLeft = 0;
        reveal.current = null;
      }
      return;
    }
    const target = reveal.current;
    reveal.current = null;
    const slot = layout.lanes.find((l) => l.key === target)?.slot;
    const first =
      target === null
        ? Math.round(scroller.scrollLeft / pitch)
        : slot === undefined
          ? 0
          : Math.min(
              Math.max(0, slot - frozen),
              Math.max(
                Math.round(scroller.scrollLeft / pitch),
                slot - capacity + 1,
              ),
            );
    scroller.scrollLeft = Math.min(first, last) * pitch;
    if (heads.current) heads.current.scrollLeft = scroller.scrollLeft;
    setOffset(Math.round(scroller.scrollLeft / pitch));
  }, [layout, capacity, pitch, last, frozen, weekly]);
  const capture = useBoardMotion(root, weekly ? week : day);
  const reorder: MoveColumn = (order, from, to) => {
    const next = reorderColumns(
      schedules.map((row) => row.selection),
      order,
      from,
      to,
      pin,
    );
    if (!next) return;
    capture();
    reveal.current = order[from];
    if (next.unpin) onUnpin(order[0]);
    onReorder(next.groups);
  };
  const drag = useColumnOrder(reorder, false, scroll);
  function change(action: ColumnChange) {
    const next = changeColumns(shown, keys, action);
    const folding =
      action.type === 'toggle' && next.folded.includes(action.key);
    setLastFold(folding ? action.key : undefined);
    capture();
    reveal.current =
      action.type === 'toggle' ? (!folding ? action.key : null) : '';
    onChoice(next);
  }
  function showColumns(trigger: HTMLElement) {
    if (wide) {
      capture();
      setPanel(!docked);
    } else {
      lastTrigger.current = trigger;
      setSheet('columns');
    }
  }
  function move(step: number) {
    const next = Math.max(0, Math.min(last, currentOffset + step));
    scroll.current?.scrollTo({
      left: next * pitch,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }
  function sync() {
    const x = scroll.current?.scrollLeft;
    if (x === undefined) return;
    if (heads.current) heads.current.scrollLeft = x;
    setOffset(Math.round(x / pitch));
  }
  function cellView(cell: BoardCell) {
    const { block, slot, members, linkedTo } = cell;
    const key =
      ids.get(block.identity)! +
      (linkedTo ? ':link:' + scheduleKey(members[0]) : '');
    return renderLesson(
      cell,
      slot * pitch,
      pitch * members.length - gap,
      key,
      ticks.includes(block.lesson.start),
    );
  }
  function renderLesson(
    cell: BoardCell,
    left: number,
    w: number,
    key: string,
    axis: boolean,
  ) {
    const { block, members, top, height: cellHeight, linkedTo } = cell;
    const owner = members[0];
    const color = (i: number) =>
      chipColor(colors[scheduleKey(members[i])] ?? 0);
    const stripe =
      members.length === 1
        ? color(0)
        : `linear-gradient(to bottom,${members.map((_, i) => color(i) + ' ' + (100 * i) / members.length + '% ' + (100 * (i + 1)) / members.length + '%').join(',')})`;
    const style = {
      left,
      top,
      width: w,
      height: cellHeight,
      '--edge-color': stripe,
      '--owner': color(0),
    } as CSSProperties;
    return (
      <LessonCard
        key={key}
        eventKey={key}
        linkedTo={linkedTo?.label}
        block={block}
        style={style}
        colors={colors}
        presentationOwner={owner}
        subgroupCatalog={subgroupCatalog}
        hiddenKinds={hiddenKinds}
        spotlightIds={actions.spotlightIds}
        timing={linkedTo ? undefined : personal?.label(block.memberLessons)}
        compact={narrow}
        headed
        axisStart={axis}
        sheet={mobile}
        face={
          isMilitaryPreparation(block.lesson.subject) ? undefined : (
            <BoardFace cell={cell} axisStart={axis} colors={colors} width={w} />
          )
        }
      />
    );
  }
  function columns(exit?: () => void) {
    return (
      <WeekColumns
        rows={rows}
        visible={visible}
        pin={pin}
        personal={actions.personal}
        colors={colors}
        day={day}
        start={start}
        end={end}
        minute={clock}
        change={change}
        move={reorder}
        manage={() => actions.onManage('')}
        done={exit}
      />
    );
  }
  const foldLabel = `Колонки · ${visible.length}${visible.length !== rows.length ? ' из ' + rows.length : ''}`;
  const slots = layout.slots;
  const trackWidth = grouped
    ? legend.length * pitch + 46
    : Math.max(0, slots * pitch - gap);
  const hidden = !!rows.length && visible.length < rows.length;
  const panelLabel = docked ? 'Скрыть обзор расписаний' : 'Выбрать колонки';
  const canZoom = fittingColumns(false) !== fittingColumns(true);
  const inView = layout.lanes.filter(
    (lane) =>
      lane.slot < frozen ||
      (lane.slot + lane.span > frozen + currentOffset &&
        lane.slot < currentOffset + capacity),
  );
  // The roster keeps every selection. The seven compact timelines follow
  // the actual columns on screen, even for a 30-schedule comparison.
  const tracks = inView.map((lane) => lane.key);
  return (
    <div
      ref={root}
      className="week-board"
      data-weekly={weekly || undefined}
      style={
        {
          '--side': side + 'px',
          '--axis': rail + 'px',
          '--pitch': pitch + 'px',
          '--pad': edge + 'px',
          '--frozen': frozen * pitch + 'px',
          '--track': trackWidth + 'px',
          '--board-height': height + 'px',
          '--hour': 60 * scale + 'px',
        } as CSSProperties
      }
    >
      <span className="sr-only" role="status">
        {drag.announcement}
      </span>
      {!weekly && (
        <WeekOverview
          activity
          columns={days}
          sources={tracks}
          colors={colors}
          start={start}
          end={end}
          day={day}
          today={today}
          loading={loading}
          disabled={false}
          onDay={onDay}
        />
      )}
      {rows.length ? (
        <div className="board-layout">
          {docked && (
            <aside aria-label="Обзор расписаний" data-motion="panel">
              {columns()}
            </aside>
          )}
          <div className="board-main">
            <div className="board-head">
              {many ? (
                <button
                  type="button"
                  className="board-choose"
                  ref={columnsButton}
                  title={panelLabel}
                  aria-label={panelLabel}
                  aria-expanded={docked || sheet === 'columns'}
                  onClick={(e) => showColumns(e.currentTarget)}
                >
                  <Icon name="columns" size={17} />
                </button>
              ) : (
                <span />
              )}
              <div
                onScroll={(e) => {
                  if (
                    scroll.current &&
                    scroll.current.scrollLeft !== e.currentTarget.scrollLeft
                  )
                    scroll.current.scrollLeft = e.currentTarget.scrollLeft;
                }}
                {...drag.handlers}
                className="board-head-window"
                ref={heads}
                onFocusCapture={(e) => {
                  const target = e.target.closest<HTMLElement>('.board-label');
                  const scroller = scroll.current;
                  if (
                    !scroller ||
                    !target ||
                    target.dataset.fixed ||
                    !e.target.matches(':focus-visible')
                  )
                    return;
                  const left = target.offsetLeft;
                  if (left < scroller.scrollLeft + frozen * pitch)
                    scroller.scrollLeft = left - frozen * pitch;
                  else if (
                    left + target.offsetWidth >
                    scroller.scrollLeft + scroller.clientWidth
                  )
                    scroller.scrollLeft =
                      left + target.offsetWidth - scroller.clientWidth;
                  sync();
                }}
              >
                <div className="board-head-track">
                  {layout.lanes
                    .slice(0, legend.length)
                    .map(({ key, slot, span }) => {
                      const data = byKey.get(key)!;
                      return (
                        <div
                          key={key}
                          data-sort-key={key}
                          data-motion={'head:' + key}
                          className="board-label"
                          data-fixed={slot < frozen ? 'true' : undefined}
                          style={{
                            width: Math.min(
                              pitch * span,
                              trackWidth - slot * pitch,
                            ),
                            left: slot * pitch,
                          }}
                        >
                          <ColumnHeading
                            row={data}
                            actions={actions}
                            catalog={subgroupCatalog}
                            day={day}
                            color={chipColor(colors[key] ?? 0)}
                            column={
                              many
                                ? {
                                    pinned: pin === key,
                                    pin: () => change({ type: 'pin', key }),
                                    fold:
                                      visible.length > 1
                                        ? () => {
                                            columnsButton.current?.focus({
                                              preventScroll: true,
                                            });
                                            change({ type: 'toggle', key });
                                          }
                                        : undefined,
                                    only:
                                      visible.length > 1
                                        ? () => change({ type: 'only', key })
                                        : undefined,
                                  }
                                : undefined
                            }
                          />
                        </div>
                      );
                    })}
                  {grouped && (
                    <button
                      className="legend-more"
                      style={{ left: legend.length * pitch }}
                      aria-label={'Ещё расписаний · ' + (visible.length - 3)}
                      onClick={(e) => showColumns(e.currentTarget)}
                    >
                      +{visible.length - 3}
                    </button>
                  )}
                  {!many && (
                    <button
                      className="legend-compare"
                      style={{ left: pitch }}
                      onClick={() => actions.onManage('')}
                    >
                      <Icon name="plus" size={16} />
                      Сравнить
                    </button>
                  )}
                </div>
              </div>
            </div>
            {plan}
            {openDay ? (
              <SevenDays
                day={day}
                days={days}
                minimum={minimum}
                today={today}
                minute={minute}
                start={start}
                end={end}
                schedules={schedules}
                visible={visible}
                colors={colors}
                width={width}
                layers={layers}
                spotlightIds={actions.spotlightIds}
                openDay={openDay}
                renderLesson={renderLesson}
              />
            ) : (
              <div
                className="board-timetable"
                data-calendar-date={day}
                data-lesson-region
                tabIndex={-1}
              >
                <TimeRail
                  start={start}
                  end={end}
                  scale={scale}
                  height={height}
                  ticks={ticks}
                  minute={clock}
                  nextStart={personal?.next?.start}
                />
                <ComparisonHighlights
                  result={{
                    presence: result.presence,
                    free: result.complete
                      ? result.free.filter((r) =>
                          remaining(r, day === today ? minute : 0, minimum),
                        )
                      : [],
                  }}
                  layers={layers}
                  saved={saved}
                  start={start}
                  scale={scale}
                />
                <div
                  ref={scroll}
                  className="board-scroll"
                  onScroll={sync}
                  onTouchStart={(e) => {
                    swipe.current =
                      !last && e.touches.length === 1 ? e.touches[0] : null;
                  }}
                  onTouchEnd={(e) => {
                    const from = swipe.current;
                    swipe.current = null;
                    if (!from || last || !e.changedTouches.length) return;
                    const to = e.changedTouches[0];
                    const dx = to.clientX - from.clientX,
                      dy = to.clientY - from.clientY;
                    if (Math.abs(dx) > Math.max(52, Math.abs(dy) * 1.5))
                      onDay(addDays(day, dx < 0 ? 1 : -1));
                  }}
                  aria-label="Колонки расписаний"
                  role="region"
                  tabIndex={last ? 0 : -1}
                >
                  <div className="board-track">
                    {layout.lanes.map(({ key, empty, slot, span }) => {
                      const row = byKey.get(key)!;
                      const issue = dayStatus(row, day);
                      return (
                        <div
                          key={key}
                          className="board-band"
                          data-fixed={slot < frozen ? 'true' : undefined}
                          style={{
                            left: pitch * slot,
                            width: pitch * span - gap,
                          }}
                        >
                          {empty && (
                            <span
                              className={
                                issue ? 'text-u-warning' : 'text-u-muted'
                              }
                            >
                              <Icon
                                name={issue ? 'alert' : 'calendar'}
                                size={15}
                              />
                              {issue || 'Нет пар'}
                            </span>
                          )}
                        </div>
                      );
                    })}
                    {Array.from({ length: slots - frozen }, (_, i) => (
                      <i
                        aria-hidden="true"
                        className="board-snap"
                        style={{ left: (frozen + i) * pitch }}
                        key={i}
                      />
                    ))}
                    {frozen > 0 && (
                      <div className="board-frozen">
                        {cells.filter((c) => c.slot < frozen).map(cellView)}
                      </div>
                    )}
                    {cells.filter((c) => c.slot >= frozen).map(cellView)}
                  </div>
                </div>
              </div>
            )}
            <div className="board-tools" hidden={!many && !weekly}>
              {many && (
                <button
                  type="button"
                  aria-expanded={docked || sheet === 'columns'}
                  onClick={(e) => showColumns(e.currentTarget)}
                >
                  <Icon name={docked ? 'hidePanel' : 'showPanel'} size={16} />
                  {foldLabel}
                </button>
              )}
              {openDay && (
                <button
                  type="button"
                  className="week-open-day"
                  onClick={() => openDay(day)}
                >
                  <span>
                    {formatDay(day, {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                    })}
                  </span>
                  · Открыть день <Icon name="right" size={15} />
                </button>
              )}
              {!weekly && !!last && (
                <div className="board-pager">
                  <button
                    type="button"
                    aria-label="Предыдущая колонка"
                    disabled={!currentOffset}
                    onClick={() => move(-1)}
                  >
                    <Icon name="left" size={16} />
                  </button>
                  <span aria-hidden="true">
                    <i
                      style={{
                        width:
                          (100 * (capacity - frozen)) / (slots - frozen) + '%',
                        left: (100 * currentOffset) / (slots - frozen) + '%',
                      }}
                    />
                  </span>
                  <button
                    type="button"
                    aria-label="Следующая колонка"
                    disabled={currentOffset >= last}
                    onClick={() => move(1)}
                  >
                    <Icon name="right" size={16} />
                  </button>
                </div>
              )}
              {!weekly && canZoom && (
                <button
                  type="button"
                  className="board-zoom"
                  onClick={() => {
                    capture();
                    setDense(!dense);
                  }}
                >
                  <Icon name={dense ? 'expand' : 'fold'} size={16} />
                  {dense ? 'Крупнее' : 'Плотнее'}
                </button>
              )}
            </div>
            {hidden && (
              <div className="board-return">
                {comeback ? (
                  <button
                    type="button"
                    onClick={() => {
                      columnsButton.current?.focus({ preventScroll: true });
                      change({
                        type: 'toggle',
                        key: scheduleKey(comeback.selection),
                      });
                    }}
                  >
                    <Icon name="expand" size={15} />
                    <span>Вернуть {comeback.selection.label}</span>
                  </button>
                ) : (
                  <span>Свёрнуто · {rows.length - visible.length}</span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    columnsButton.current?.focus({ preventScroll: true });
                    change({ type: 'all' });
                  }}
                >
                  Показать все
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <p className="p-6 text-center text-u-muted">
          Все колонки скрыты в настройках отображения.
        </p>
      )}
      {eligible >= 2 && (
        <button
          type="button"
          className="board-summary"
          onClick={(e) => {
            lastTrigger.current = e.currentTarget;
            setSheet('summary');
          }}
        >
          <strong className={scope.excluded.length ? 'text-u-warning' : ''}>
            {scope.excluded.length
              ? `Учтено ${scope.included.length} из ${eligible}`
              : `В расчёте · ${eligible}`}
            {saved && ' · Сохранено'}
            <Icon name="right" size={15} />
          </strong>
          {scope.included.length >= 2 ? (
            (mode === 'free'
              ? (['free', 'presence'] as const)
              : (['presence', 'free'] as const)
            ).map((layer) => (
              <span key={layer}>
                {layer === 'presence' ? 'В вузе вместе' : 'Все окна'}{' '}
                <b>{result[layer].length}</b>
              </span>
            ))
          ) : (
            <span>{loading ? 'Загрузка…' : 'Общий результат недоступен'}</span>
          )}
        </button>
      )}
      <Sheet
        title="Колонки"
        open={sheet === 'columns'}
        onClose={() => setSheet(undefined)}
        returnTo={() => lastTrigger.current ?? true}
        className="columns-sheet"
      >
        <p>
          Перетаскивай строки за точки слева. Сними галочку, чтобы скрыть
          расписание и оставить его в расчёте.
        </p>
        {columns(() => setSheet(undefined))}
      </Sheet>
      <Sheet
        title="Сравнение расписаний"
        open={sheet === 'summary'}
        onClose={() => setSheet(undefined)}
        returnTo={() => lastTrigger.current ?? true}
      >
        {summary}
      </Sheet>
    </div>
  );
}
