import { useState } from 'react';
import { chipColor, type GroupColors } from '../../../lib/colors.ts';
import { omskMinute, omskToday, timeLabel } from '../../../lib/dates.ts';
import { compareDay, lessonsFor, merge } from '../../../lib/domain.ts';
import { scheduleKey } from '../../../lib/schedule-ref.ts';
import { selectionLabel } from '../../../lib/subgroups.ts';
import type { DayResult, GroupSchedule, Interval } from '../../../lib/types.ts';
import { useMinuteClock } from '../../../lib/use-minute-clock.ts';

interface Props {
  schedules: GroupSchedule[];
  mine: GroupSchedule;
  day: string;
  colors: GroupColors;
  all: DayResult;
}

const range = ({ start, end }: Interval) =>
  `${timeLabel(start)}–${timeLabel(end)}`;

export default function Meeting({ schedules, mine, day, colors, all }: Props) {
  const [picked, setPicked] = useState('');
  const now = useMinuteClock();
  const friends = schedules.filter((row) => row !== mine);
  const peer = friends.find((row) => scheduleKey(row.selection) === picked);
  const selected = peer ? [mine, peer] : schedules;
  const result = peer ? compareDay(selected, day) : all;
  const saved = selected.some((row) => row.error || row.snapshot?.stale);
  const today = !saved && day === omskToday(now);
  const minute = today ? omskMinute(now) : -1;
  const slot = result.free.find((interval) => interval.end > minute);
  const presence = result.presence[0];
  const color = (row: GroupSchedule) =>
    chipColor(colors[scheduleKey(row.selection)] ?? 0);
  const left = slot ? Math.max(0, slot.start - 5) : 0;
  const right = slot ? Math.min(1440, slot.end + 5) : 0;
  const segment = ({ start, end }: Interval) => ({
    left: `${(100 * (Math.max(start, left) - left)) / (right - left)}%`,
    right: `${(100 * (right - Math.min(end, right))) / (right - left)}%`,
  });
  return (
    <div className="meeting-body pb-2 text-sm motion-safe:animate-lesson-appear">
      <div
        className="flex flex-wrap gap-1"
        role="group"
        aria-label={`Сравнить ${selectionLabel(mine.selection)} с другими группами`}
      >
        {[undefined, ...friends].map((row) => {
          const id = row ? scheduleKey(row.selection) : '';
          return (
            <button
              type="button"
              className="flex min-h-11 flex-auto cursor-pointer items-center justify-center gap-1 rounded-u-control border border-u-line-soft bg-transparent px-1 text-xs text-u-ink hover:bg-u-well aria-pressed:border-u-selection-border aria-pressed:bg-u-selection aria-pressed:text-u-selection-ink"
              key={id}
              aria-pressed={row === peer}
              onClick={() => setPicked(id)}
            >
              {row && (
                <span
                  className="size-2 rounded-sm"
                  style={{ backgroundColor: color(row) }}
                />
              )}
              {row ? selectionLabel(row.selection) : `Все ${schedules.length}`}
            </button>
          );
        })}
      </div>
      <div aria-live="polite" className="pt-2">
        {!result.complete ? (
          <p className="m-0 text-u-warning">Не хватает данных для сравнения</p>
        ) : (
          <>
            {saved && (
              <p className="m-0 text-xs text-u-muted">По сохранённым данным</p>
            )}
            {presence ? (
              <>
                <div className="flex flex-wrap items-baseline justify-between gap-x-1">
                  <span className="text-u-muted">В вузе по расписанию</span>
                  <strong>{range(presence)}</strong>
                </div>
                {slot ? (
                  <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-1">
                    <span>
                      {minute >= slot.start
                        ? 'Окно сейчас'
                        : today
                          ? 'Ближайшее окно'
                          : 'Первое окно'}
                    </span>
                    <strong className="tabular-nums">
                      {range(slot)} · {minute >= slot.start ? 'ещё ' : ''}
                      {slot.end - Math.max(slot.start, minute)} мин
                    </strong>
                  </div>
                ) : (
                  <p className="m-0">
                    {result.free.length
                      ? 'На сегодня общих окон больше нет'
                      : 'Общих окон нет'}
                  </p>
                )}
              </>
            ) : (
              <p className="m-0">Нет общего времени в вузе</p>
            )}
          </>
        )}
      </div>
      {result.complete && slot && (
        <div
          aria-hidden="true"
          className="mt-2 grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-1.5 text-xs"
        >
          <div />
          <div className="flex justify-between text-[11px] text-u-muted">
            <span>{timeLabel(left)}</span>
            <span>{timeLabel(right)}</span>
          </div>
          {(all.complete ? [mine, ...friends] : selected).map((row) => {
            const busy = merge(
              lessonsFor(row).filter(
                (l) => l.date === day && l.start < right && l.end > left,
              ),
            );
            const active = selected.includes(row);
            return (
              <div key={scheduleKey(row.selection)} className="contents">
                <span className={active ? 'font-semibold' : 'text-u-muted'}>
                  {selectionLabel(row.selection)}
                </span>
                <div className="relative h-4 overflow-hidden rounded-sm bg-u-well">
                  {busy.map((slot) => (
                    <span
                      key={slot.start}
                      className={`absolute inset-y-0 ${active ? '' : 'opacity-35'}`}
                      style={{ ...segment(slot), backgroundColor: color(row) }}
                    />
                  ))}
                  {active && (
                    <span
                      className="absolute inset-y-0 border-x border-u-selection-border bg-u-selection"
                      style={segment(slot)}
                    />
                  )}
                </div>
              </div>
            );
          })}
          <div className="col-span-2 flex items-center justify-end gap-1 text-[11px] text-u-muted">
            <span className="size-2 rounded-sm border border-u-selection-border bg-u-selection" />
            Общее окно
          </div>
        </div>
      )}
    </div>
  );
}
