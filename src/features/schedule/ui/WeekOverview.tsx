import { memo } from 'react';
import { chipColor, type GroupColors } from '../../../lib/colors.ts';
import { formatDay } from '../../../lib/dates.ts';
import type { GroupSchedule } from '../../../lib/types.ts';
import type { WeekItem } from '../model/week-layout.ts';

interface OverviewDay {
  date: string;
  events: { occurrences: Pick<WeekItem, 'block'>[] };
  empty: boolean;
  unavailable: GroupSchedule[];
  saved: boolean;
}

// Keep the same morning-to-evening axis and source order as the column list.
function Activity({
  events,
  sources,
  colors,
  start,
  end,
}: {
  events: OverviewDay['events'];
  sources: string[];
  colors: GroupColors;
  start: number;
  end: number;
}) {
  const tracks = sources.map((key) =>
    events.occurrences.filter(({ block }) => !!block.memberLessons[key]),
  );
  if (!tracks.some((track) => track.length))
    return <span className="day-elsewhere">+{events.occurrences.length}</span>;
  return (
    <span className="day-activity">
      {tracks.map((track, i) => (
        <span
          key={sources[i]}
          style={{ color: chipColor(colors[sources[i]] ?? 0) }}
        >
          {track.map(({ block }) => (
            <i
              key={block.identity}
              style={{
                left:
                  ((block.lesson.start - start) / (end - start)) * 100 + '%',
                width:
                  ((block.lesson.end - block.lesson.start) / (end - start)) *
                    100 +
                  '%',
              }}
            />
          ))}
        </span>
      ))}
    </span>
  );
}

function WeekOverview({
  activity = false,
  columns,
  sources,
  colors,
  start,
  end,
  day,
  today,
  loading,
  disabled,
  onDay,
}: {
  activity?: boolean;
  columns: OverviewDay[];
  sources: string[];
  colors: GroupColors;
  start: number;
  end: number;
  day: string;
  today: string;
  loading: boolean;
  disabled: boolean;
  onDay: (date: string) => void;
}) {
  return (
    <nav
      className={`week-overview flex px-1 pb-1 ${activity ? 'board-days' : ''}`}
      data-schedule-days
      aria-label="Обзор недели"
      inert={disabled}
    >
      <div className="relative grid min-w-0 flex-1 grid-cols-7">
        {!disabled && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-1/7 rounded-[5px] bg-u-selection motion-safe:transition-transform motion-safe:duration-[160ms] motion-safe:ease-out forced-colors:border forced-colors:border-[Highlight]"
            style={{
              transform: `translateX(${columns.findIndex((column) => column.date === day) * 100}%)`,
            }}
          />
        )}
        {columns.map(({ date, events, empty, unavailable, saved }) => {
          const selected = !disabled && date === day;
          const missing = unavailable.length > 0;
          const pending = missing && unavailable.some((row) => row.loading);
          const count = events.occurrences.reduce(
            (n, item) => n + (item.block.parallel?.length ?? 1),
            0,
          );
          const status =
            pending || disabled
              ? 'Загрузка'
              : missing
                ? 'Данные неполные'
                : empty
                  ? 'Занятий нет'
                  : !count
                    ? 'Занятия скрыты'
                    : '';
          const label = formatDay(date, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          });
          return (
            <button
              type="button"
              key={date}
              title={
                activity
                  ? label +
                    ' · Линии по цветам колонок, слева направо по времени'
                  : undefined
              }
              data-schedule-day={date}
              tabIndex={selected ? 0 : -1}
              aria-pressed={selected}
              aria-current={date === today ? 'date' : undefined}
              aria-label={[
                label,
                count
                  ? `${activity ? 'Занятий за день' : 'Занятий на шкале'}: ${count}`
                  : '',
                status,
                saved ? 'Сохранённые данные' : '',
              ]
                .filter(Boolean)
                .join('. ')}
              className={`relative flex min-w-0 cursor-pointer flex-col items-stretch rounded-u-control border-0 bg-transparent px-1 pb-1 text-[12px] focus-visible:z-[1] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-u-ink ${selected ? 'font-bold text-u-selection-ink forced-colors:text-[Highlight]' : 'text-u-ink'}`}
              onClick={() => onDay(date)}
            >
              <span
                className={`pt-1 text-[11px] leading-[14px] capitalize ${!selected && date === today ? 'font-bold underline underline-offset-2' : ''} ${empty && !selected ? 'text-u-muted' : ''}`}
              >
                {formatDay(date, { weekday: 'short' })}
                <strong className="block text-base leading-[18px] font-semibold tabular-nums">
                  {Number(date.slice(8))}
                </strong>
              </span>
              <span
                aria-hidden="true"
                className="relative mx-0.5 mt-1 block h-4 overflow-hidden rounded-xs"
              >
                {count && activity ? (
                  <Activity
                    events={events}
                    start={start}
                    end={end}
                    sources={sources}
                    colors={colors}
                  />
                ) : count ? (
                  <svg
                    viewBox={`0 0 100 ${end - start}`}
                    preserveAspectRatio="none"
                    className="relative block size-full"
                  >
                    {sources.map((key, i) => {
                      // Shared cards occupy every participant's track in the overview.
                      const color = chipColor(colors[key] ?? 0);
                      const pitch = 100 / sources.length;
                      const gap = Math.min(4, pitch / 5);
                      const path = events.occurrences
                        .flatMap(({ block }) => {
                          if (!block.memberLessons[key]) return [];
                          const { start: from, end: to } = block.lesson;
                          return [
                            `M${pitch * i + gap / 2} ${from - start}h${pitch - gap}v${Math.max(12, to - from - 9)}h-${pitch - gap}Z`,
                          ];
                        })
                        .join('');
                      return (
                        path && (
                          <path
                            key={key}
                            d={path}
                            fill={`light-dark(color-mix(in srgb, ${color} 68%, var(--u-ink)), ${color})`}
                            opacity={saved ? 0.6 : 0.9}
                            className="forced-colors:fill-[ButtonText]"
                          />
                        )
                      );
                    })}
                  </svg>
                ) : (
                  <span className="absolute inset-0 grid place-items-center text-u-muted">
                    {loading && (pending || disabled)
                      ? '…'
                      : missing
                        ? '?'
                        : empty
                          ? '—'
                          : '·'}
                  </span>
                )}
                {!!count && missing && (
                  <span className="absolute right-0 bottom-0 text-[10px] font-bold text-u-warning">
                    {pending ? '…' : '?'}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export default memo(WeekOverview);
