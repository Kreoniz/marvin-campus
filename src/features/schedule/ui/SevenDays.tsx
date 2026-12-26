import { remaining } from '../../../lib/planner.ts';
import { useMemo, type CSSProperties, type ReactNode } from 'react';
import { chipColor, type GroupColors } from '../../../lib/colors.ts';
import { formatDay, timeLabel } from '../../../lib/dates.ts';
import { compareDay } from '../../../lib/domain.ts';
import {
  presentationKeys,
  type LessonBlock,
} from '../../../lib/lesson-layout.ts';
import { scheduleKey } from '../../../lib/schedule-ref.ts';
import type { GroupSchedule, Selection } from '../../../lib/types.ts';
import { axisLabels } from '../model/vertical-layout.ts';
import {
  overflowTimes,
  weekLessonCount,
  weekRanges,
  type BoardCell,
} from '../model/week-board.ts';
import Icon from '../../../shared/ui/Icon.tsx';
import ComparisonHighlights, {
  type CalendarLayers,
} from './ComparisonHighlights.tsx';
import TimeRail from './TimeRail.tsx';
import WeekOverflow from './WeekOverflow.tsx';

interface DateColumn {
  date: string;
  blocks: LessonBlock[];
  unavailable: GroupSchedule[];
  saved: boolean;
}

interface Props {
  days: DateColumn[];
  day: string;
  today: string;
  minute: number;
  start: number;
  end: number;
  schedules: GroupSchedule[];
  visible: Selection[];
  colors: GroupColors;
  width: number;
  layers: CalendarLayers;
  minimum: number;
  spotlightIds: string[];
  openDay: (date: string, key?: string) => void;
  renderLesson: (
    cell: BoardCell,
    left: number,
    width: number,
    id: string,
    axis: boolean,
  ) => ReactNode;
}

function status({ unavailable, blocks }: DateColumn, shown: boolean) {
  if (unavailable.length)
    return unavailable.some((row) => row.loading)
      ? 'Загрузка…'
      : 'Данные неполные';
  if (!shown) return blocks.length ? 'Пары скрыты' : 'Нет пар';
  return '';
}

export default function SevenDays({
  days,
  day,
  today,
  minute,
  start,
  end,
  schedules,
  visible,
  colors,
  width,
  layers,
  minimum,
  spotlightIds,
  openDay,
  renderLesson,
}: Props) {
  const small = width < 780;
  const focus = visible.slice(0, 3);
  const crowded = visible.length > 3;
  const scale = small ? 0.72 : 0.8;
  const origin = small ? 40 : 54;
  const column = (width - origin) / 7;
  const dates = useMemo(
    () =>
      days.map((date) => ({
        ...date,
        ranges: weekRanges(date.blocks, visible, start, scale),
        ids: presentationKeys(date.blocks),
        result: compareDay(schedules, date.date),
      })),
    [days, schedules, visible, start, scale],
  );
  const height = Math.max(
    (end - start) * scale,
    ...dates.flatMap((d) => d.ranges.map((r) => r.top + r.height)),
  );
  const selected = dates.findIndex((d) => d.date === day);
  const clock =
    days.some((d) => d.date === today) && minute >= start && minute < end
      ? minute
      : undefined;
  const ticks = axisLabels(
    dates.map((d) => d.ranges.map((r) => r.events[0].block.lesson.start)),
    selected,
    scale,
    clock,
  );
  const label = (date: string) =>
    formatDay(date, { weekday: 'long', day: 'numeric', month: 'long' });
  const color = (member: Selection) =>
    chipColor(colors[scheduleKey(member)] ?? 0);
  return (
    <div
      className="seven-days"
      data-small={small || undefined}
      style={
        {
          '--axis': origin + 'px',
          '--hour': 60 * scale + 'px',
          '--board-height': height + 'px',
          '--selected-day': selected,
        } as CSSProperties
      }
    >
      <nav className="seven-dates" aria-label="Дни недели" data-schedule-days>
        {dates.map((d) => {
          const state = status(d, d.ranges.length > 0);
          const count = d.ranges.reduce(
            (n, r) => n + weekLessonCount(r.events),
            0,
          );
          return (
            <button
              type="button"
              key={d.date}
              data-schedule-day={d.date}
              aria-label={[
                'Открыть день',
                label(d.date),
                count ? 'Занятий ' + count : '',
                state,
                d.saved ? 'Сохранённые данные' : '',
              ]
                .filter(Boolean)
                .join('. ')}
              aria-pressed={day === d.date}
              aria-current={d.date === today ? 'date' : undefined}
              tabIndex={d.date === day ? 0 : -1}
              title={label(d.date) + ' · ' + (state || 'Открыть день')}
              onClick={() => openDay(d.date)}
            >
              <span>
                {formatDay(d.date, {
                  weekday: column > 157 ? 'long' : 'short',
                })}
              </span>
              <strong>{Number(d.date.slice(8))}</strong>
              {d.unavailable.length > 0 ? (
                <b className="text-u-warning">
                  {state === 'Загрузка…' ? '…' : '?'}
                </b>
              ) : (
                d.saved && <Icon name="clock" size={13} />
              )}
            </button>
          );
        })}
      </nav>
      <div
        className="board-timetable seven-time"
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
        />
        <div className="seven-columns">
          {dates.map((d) => {
            const { date, ranges } = d;
            const state = status(d, !!ranges.length);
            return (
              <div
                key={date}
                className="seven-column board-track"
                data-calendar-date={date}
                data-active={date === day || undefined}
              >
                <ComparisonHighlights
                  result={{
                    presence: d.result.presence,
                    free: d.result.complete
                      ? d.result.free.filter((r) =>
                          remaining(r, date === today ? minute : 0, minimum),
                        )
                      : [],
                  }}
                  layers={layers}
                  saved={d.saved}
                  start={start}
                  scale={scale}
                />
                <button
                  type="button"
                  className="seven-open"
                  tabIndex={-1}
                  aria-label={'Открыть день. ' + label(date)}
                  onClick={() => openDay(date)}
                >
                  {!ranges.length && (
                    <span
                      className={d.unavailable.length ? 'text-u-warning' : ''}
                    >
                      {small
                        ? d.unavailable.length
                          ? state === 'Загрузка…'
                            ? '…'
                            : '?'
                          : d.blocks.length
                            ? '·'
                            : '—'
                        : state}
                    </span>
                  )}
                  {small && ranges.length > 0 && (
                    <span
                      className="seven-bars"
                      data-crowded={crowded || undefined}
                      aria-hidden="true"
                    >
                      {focus.map((member) => {
                        const key = scheduleKey(member);
                        return (
                          <span
                            key={key}
                            style={{ color: color(member) }}
                            data-muted={
                              (spotlightIds.length > 0 &&
                                !spotlightIds.includes(key)) ||
                              undefined
                            }
                          >
                            {d.blocks
                              .filter((block) => block.memberLessons[key])
                              .map((block) => (
                                <i
                                  key={block.identity}
                                  data-remote={block.lesson.remote || undefined}
                                  data-saved={
                                    block.staleMembers.includes(key) ||
                                    undefined
                                  }
                                  style={{
                                    top: (block.lesson.start - start) * scale,
                                    height: Math.max(
                                      1,
                                      (block.lesson.end - block.lesson.start) *
                                        scale -
                                        2,
                                    ),
                                  }}
                                >
                                  {visible.length === 1 &&
                                    block.lesson.end - block.lesson.start >=
                                      28 && (
                                      <b>
                                        {block.parallel?.length
                                          ? '×' + block.parallel.length
                                          : block.lesson.remote
                                            ? 'Онлайн'
                                            : block.lesson.room || '·'}
                                      </b>
                                    )}
                                </i>
                              ))}
                          </span>
                        );
                      })}
                    </span>
                  )}
                </button>
                {clock !== undefined && date === today && (
                  <span
                    className="seven-now"
                    style={{ top: (clock - start) * scale }}
                    aria-hidden="true"
                  />
                )}
                {small &&
                  crowded &&
                  overflowTimes(ranges, focus, scale).map(
                    ({ start: at, events, count }) => (
                      <WeekOverflow
                        key={at}
                        date={date}
                        events={events}
                        schedules={count}
                        colors={colors}
                        style={{ top: (at - start) * scale }}
                        openDay={openDay}
                      />
                    ),
                  )}
                {!small &&
                  ranges.map(
                    ({
                      column: lane,
                      columns,
                      top,
                      height: rangeHeight,
                      events,
                    }) => {
                      const pitch = (column - 6) / columns;
                      const left = 5 + lane * pitch;
                      const w = pitch - 3;
                      const first = events[0].block;
                      const sideBySide =
                        events.length === 2 && w >= 155 && rangeHeight >= 50;
                      if ((events.length === 1 && w >= 58) || sideBySide) {
                        const size = sideBySide ? (w - 3) / 2 : w;
                        return events.map(({ block, members }, i) =>
                          renderLesson(
                            {
                              block,
                              members,
                              slot: lane,
                              top,
                              height: rangeHeight,
                            },
                            left + i * (size + 3),
                            size,
                            date + ':' + d.ids.get(block.identity),
                            ticks.includes(block.lesson.start),
                          ),
                        );
                      }

                      // Keep the entire stack inside the original interval. Short
                      // or narrow collisions still have one complete details target.
                      const header = 16;
                      const capacity =
                        w < 82 ? 0 : Math.floor((rangeHeight - header) / 17);
                      if (capacity < 2)
                        return (
                          <WeekOverflow
                            key={first.identity}
                            date={date}
                            events={events}
                            colors={colors}
                            openDay={openDay}
                            style={{ left, top, width: w, height: rangeHeight }}
                          />
                        );
                      const shown =
                        events.length <= capacity
                          ? events.length
                          : capacity - 1;
                      const more = events.slice(shown);
                      const step =
                        (rangeHeight - header) /
                        (shown + Number(!!more.length));
                      const interval =
                        timeLabel(first.lesson.start) +
                        '–' +
                        timeLabel(first.lesson.end);
                      const count = weekLessonCount(events);
                      return (
                        <div
                          key={first.identity}
                          className="seven-stack"
                          role="group"
                          aria-label={
                            interval + ' · Одновременно занятий: ' + count
                          }
                          style={{ left, top, width: w, height: rangeHeight }}
                        >
                          <div
                            className="seven-interval"
                            aria-hidden="true"
                            style={{ height: header }}
                          >
                            <span>{interval}</span>
                            {w >= 104 && (
                              <span>
                                {w >= 162 ? 'Одновременно' : '×' + count}
                              </span>
                            )}
                          </div>
                          {events.slice(0, shown).map(({ block, members }, i) =>
                            renderLesson(
                              {
                                block,
                                members,
                                slot: lane,
                                top: header + i * step,
                                height: step - 1,
                              },
                              3,
                              w - 3,
                              date + ':' + d.ids.get(block.identity),
                              true,
                            ),
                          )}
                          {more.length > 0 && (
                            <WeekOverflow
                              date={date}
                              events={more}
                              colors={colors}
                              openDay={openDay}
                              style={{
                                left: 3,
                                top: header + step * shown,
                                height: step - 1,
                                width: w - 3,
                              }}
                            />
                          )}
                        </div>
                      );
                    },
                  )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
