import { lazy, Suspense, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { RequestError } from '../../../lib/api.ts';
import { selectionWeekOptions } from '../../../lib/schedule-queries.ts';
import {
  addDays,
  formatDay,
  monday,
  omskToday,
  omskMinute,
  timeLabel,
} from '../../../lib/dates.ts';
import {
  comparisonIssue,
  comparisonScope,
  lessonsFor,
} from '../../../lib/domain.ts';
import { availableWindow } from '../../../lib/planner.ts';
import { scheduleKey, isGroup } from '../../../lib/schedule-ref.ts';
import { selectionLabel } from '../../../lib/subgroups.ts';
import { useMinuteClock } from '../../../lib/use-minute-clock.ts';
import type { GroupSchedule, Lesson, Selection } from '../../../lib/types.ts';
import ShareTime, { hours } from './ShareTime.tsx';

const Planner = lazy(() => import('./Planner.tsx'));

function Room({ items, current }: { items: Lesson[]; current: boolean }) {
  if (!items.length) return null;
  const rooms = [
    ...new Set(
      items.map((l) => (l.remote ? 'Онлайн' : l.room || 'Без аудитории')),
    ),
  ];
  return (
    <div className="plan-room">
      <strong>
        {current ? 'Сейчас' : timeLabel(items[0].start)} · {rooms.join(' / ')}
      </strong>
      <span title={items.map((l) => l.subject).join(' · ')}>
        {items.map((l) => l.subject).join(' · ')}
      </span>
    </div>
  );
}
function Single({
  row,
  day,
  minute,
}: {
  row: GroupSchedule;
  day: string;
  minute: number;
}) {
  if (comparisonIssue(row, day)) return null;
  const events = lessonsFor(row)
    .filter((l) => l.date === day)
    .sort((a, b) => a.start - b.start);
  const current = events.filter((l) => l.start <= minute && minute < l.end);
  const starts = [
    ...new Set(events.filter((l) => l.start > minute).map((l) => l.start)),
  ];
  const next = events.filter((l) => l.start === starts[0]);
  const later = events.filter((l) => l.start === starts[1]);
  return (
    <div className="plan-rooms">
      {current.length > 0 ? (
        <Room items={current} current />
      ) : (
        <Room items={next} current={false} />
      )}
      <Room items={current.length ? next : later} current={false} />
      {!current.length && !next.length && (
        <strong>
          {!events.length ? 'В этот день пар нет' : 'Пары закончились'}
        </strong>
      )}
    </div>
  );
}

interface Props {
  rows: GroupSchedule[];
  groups: Selection[];
  day: string;
  personal: string;
  focus?: number;
  minimum: number;
  setMinimum: (value: number) => void;
  openDay: (date: string, key?: string) => void;
  add: () => void;
}

export default function PlanBar({
  rows,
  groups,
  day,
  focus,
  personal,
  minimum,
  setMinimum,
  openDay,
  add,
}: Props) {
  const now = useMinuteClock(),
    today = omskToday(now),
    minute = omskMinute(now);
  const client = useQueryClient();
  const [wait, setWait] = useState('');
  const [planner, setPlanner] = useState(false);
  const eligible = groups.filter((g) => isGroup(g) || g.kind === 'lecturer');
  const scope = comparisonScope(rows, day);
  const count = rows.length - scope.overlays.length;
  const pending = rows.filter((r) => r.loading).length;
  const missing = rows.filter((r) => !r.loading && comparisonIssue(r, day));
  const saved = rows.some((r) => r.snapshot && (r.error || r.snapshot.stale));
  const hasTeacher = scope.included.some(
    (r) => r.selection.kind === 'lecturer',
  );
  const gap =
    count >= 2 ? availableWindow(rows, day, today, minute, minimum) : undefined;
  const date = gap?.date ?? day;
  const names = comparisonScope(rows, date).included.map((r) => r.selection);
  const end = addDays(monday(day), 6);
  const incomplete =
    scope.excluded.length > 0 ||
    rows.some((r) => {
      if (r.selection.kind !== 'vuc') return false;
      for (let d = day; d <= end; d = addDays(d, 1))
        if (comparisonIssue(r, d)) return true;
      return false;
    });
  const title = incomplete
    ? 'По известным датам'
    : day === today
      ? 'Ближайшее общее окно'
      : 'Общее окно';
  const single = rows.length === 1;
  const status = gap
    ? hours(gap.interval) +
      ' · ' +
      (gap.interval.end - gap.interval.start) +
      ' мин'
    : incomplete
      ? 'Данные неполные'
      : 'До конца недели окон нет';
  const label = rows.length === groups.length ? 'В расчёте' : 'В «Моих»';
  function retry(row: GroupSchedule) {
    const options = selectionWeekOptions(row.selection, monday(day));
    const error = client.getQueryState(options.queryKey)?.error;
    if (error instanceof RequestError && error.retryAt > Date.now()) {
      setWait(
        'Источник просит паузу до ' +
          new Date(error.retryAt).toLocaleTimeString('ru-RU', {
            timeZone: 'Asia/Omsk',
          }) +
          ' по Омску.',
      );
      return;
    }
    setWait('');
    void client.refetchQueries({
      queryKey: options.queryKey,
      exact: true,
      type: 'active',
    });
  }
  return (
    <section className="plan-bar" aria-label="Время и пересечения">
      <div className="plan-line">
        {single && !missing.length && !pending && (
          <Single
            row={rows[0]}
            day={day}
            minute={day === today ? minute : -1}
          />
        )}
        {count >= 2 && (
          <>
            <div className="plan-gap">
              <small>
                {title}
                {date !== today &&
                  ' · ' +
                    formatDay(date, {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                    })}
              </small>
              {gap ? (
                <button
                  type="button"
                  className="gap-result"
                  title="Открыть день"
                  onClick={() => openDay(date)}
                >
                  {status}
                </button>
              ) : (
                <strong>{pending ? 'Сверяем расписания…' : status}</strong>
              )}
            </div>
            <select
              aria-label="Минимум минут в окне"
              value={minimum}
              onChange={(e) => setMinimum(Number(e.target.value))}
            >
              {[0, 15, 20, 30, 45, 60].map((n) => (
                <option key={n} value={n}>
                  {n ? 'от ' + n + ' мин' : 'Любое'}
                </option>
              ))}
            </select>
            {gap && (
              <ShareTime
                date={date}
                interval={gap.interval}
                groups={names}
                saved={saved}
                description={
                  hasTeacher
                    ? 'Окно в расписаниях занятий'
                    : 'Общее окно между парами'
                }
                short
              />
            )}
          </>
        )}
        {!single && count < 2 && (
          <strong>
            {scope.overlays.length
              ? 'Аудитории · занятость'
              : 'Выбери расписания'}
          </strong>
        )}
        {!single && (
          <span className="plan-scope">
            {focus !== undefined && focus < rows.length && (
              <>В фокусе {focus} · </>
            )}
            {label} {scope.included.length}
            {scope.excluded.length > 0 && ' из ' + count}
          </span>
        )}
        {eligible.length >= 2 && (
          <button className="open-planner" onClick={() => setPlanner(true)}>
            Пересечения
          </button>
        )}
      </div>
      {!!pending && (
        <div className="plan-note" role="status">
          Загружаем ещё {pending} из {rows.length}
        </div>
      )}
      {saved && (
        <div className="plan-note">Сохранённые данные · возможны изменения</div>
      )}
      {(hasTeacher || !!scope.overlays.length) && (
        <div className="plan-note">
          {hasTeacher && 'У преподавателя видны только занятия. '}
          {scope.overlays.length > 0 &&
            'Аудитории показывают занятость и не входят в расчёт.'}
        </div>
      )}
      {!!missing.length && (
        <div role="status" className="plan-issues">
          {wait}
          {missing.map((row) => (
            <span key={scheduleKey(row.selection)}>
              {selectionLabel(row.selection)} ·{' '}
              {comparisonIssue(row, day) === 'coverage'
                ? 'дата не опубликована'
                : comparisonIssue(row, day) === 'subgroup'
                  ? 'уточни подгруппу'
                  : 'нет данных'}
              {comparisonIssue(row, day) === 'missing' && (
                <button disabled={row.fetching} onClick={() => retry(row)}>
                  Повторить
                </button>
              )}
            </span>
          ))}
        </div>
      )}
      {planner && eligible.length >= 2 && (
        <Suspense fallback={<div role="status">Открываем поиск…</div>}>
          <Planner
            key={eligible.map(scheduleKey).join(',')}
            day={day}
            minimum={minimum}
            groups={eligible}
            personal={personal}
            onClose={() => setPlanner(false)}
            add={() => {
              setPlanner(false);
              add();
            }}
            openDay={(date, key) => {
              setPlanner(false);
              openDay(date, key);
            }}
          />
        </Suspense>
      )}
    </section>
  );
}
