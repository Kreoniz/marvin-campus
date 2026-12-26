import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Dialog } from 'unlikely-ui/dialog';
import { Button } from 'unlikely-ui/button';
import { usableSnapshot } from '../../../lib/cache-policy.ts';
import {
  addDays,
  formatDay,
  monday,
  omskToday,
  omskMinute,
  timeLabel,
} from '../../../lib/dates.ts';
import { comparisonIssue } from '../../../lib/domain.ts';
import {
  intersections,
  remaining,
  semester,
  weekRange,
} from '../../../lib/planner.ts';
import { isGroup, scheduleKey } from '../../../lib/schedule-ref.ts';
import { selectionLabel } from '../../../lib/subgroups.ts';
import type { Interval, Lesson, Selection } from '../../../lib/types.ts';
import { useMinuteClock } from '../../../lib/use-minute-clock.ts';
import Icon from '../../../shared/ui/Icon.tsx';
import { plannerWeek, type PlannerWeek } from '../model/planner-week.ts';
import ShareTime, { hours } from './ShareTime.tsx';

const filters = {
  all: 'Все совпадения',
  shared: 'Общие пары',
  parallel: 'Пары одновременно',
  free: 'Общие окна',
  presence: 'В вузе вместе',
  visits: 'У аудитории',
};
type Filter = keyof typeof filters;
interface Hit {
  date: string;
  interval: Interval;
  title: string;
  details: string;
  saved: boolean;
  kind: Exclude<Filter, 'all'>;
}
function describe(l: Lesson) {
  return [
    l.subject,
    l.remote ? 'Онлайн' : l.room || 'Аудитория не указана',
    l.teacher,
  ]
    .filter(Boolean)
    .join(' · ');
}
function dateLabel(date: string) {
  return formatDay(date, { weekday: 'short', day: 'numeric', month: 'short' });
}

function matches(rows: PlannerWeek['rows'], date: string, minimum: number) {
  const result = intersections(rows, date);
  const hits: Hit[] = [];
  if (!result) return hits;
  const saved = rows.some((r) => r.error || r.snapshot?.stale);
  function add(
    interval: Interval,
    kind: Hit['kind'],
    title: string,
    details: string,
  ) {
    hits.push({ date, interval, kind, title, details, saved });
  }
  for (const l of result.lessons) add(l, 'shared', 'Общая пара', describe(l));
  for (const p of result.parallel) {
    if (p.shared) continue;
    add(
      p,
      'parallel',
      'Занятия совпадают по времени',
      [p.left, p.right]
        .map((l, i) => selectionLabel(rows[i].selection) + ' · ' + describe(l))
        .join('\n'),
    );
  }
  for (const window of result.free)
    if (remaining(window, 0, minimum))
      add(
        window,
        'free',
        'Общее окно',
        window.end - window.start + ' мин между занятиями',
      );
  for (const span of result.presence)
    add(span, 'presence', 'В вузе по расписанию', 'Включая время занятий');
  for (const v of result.visits)
    add(
      v,
      'visits',
      (v.before ? 'Перед парой' : 'После пары') + ' · ' + v.lesson.room,
      timeLabel(v.lesson.start) +
        '–' +
        timeLabel(v.lesson.end) +
        ' · ' +
        v.lesson.subject +
        ' · присутствие преподавателя не гарантировано',
    );
  return hits;
}

interface Props {
  groups: Selection[];
  day: string;
  minimum: number;
  personal: string;
  onClose: () => void;
  add: () => void;
  openDay: (date: string, key: string) => void;
}
export default function Planner({
  groups,
  day,
  minimum,
  personal,
  onClose,
  add,
  openDay,
}: Props) {
  const client = useQueryClient();
  const first =
    groups.find((g) => scheduleKey(g) === personal) ??
    groups.find(isGroup) ??
    groups[0];
  const second =
    groups.find((g) => g.kind === 'lecturer' && g !== first) ??
    groups.find((g) => g !== first)!;
  const [ids, setIds] = useState([first, second].map(scheduleKey));
  const pair = ids.map((key) => groups.find((g) => scheduleKey(g) === key)!);
  const visits = pair.some(isGroup) && pair.some((g) => g.kind === 'lecturer');
  const [range, setRange] = useState(() => semester(day));
  const [filter, setFilter] = useState<Filter>(visits ? 'visits' : 'all');
  const [term, setTerm] = useState('');
  const [pages, setPages] = useState<PlannerWeek[]>([]);
  const [running, setRunning] = useState(false);
  const [started, setStarted] = useState(false);
  const [resumeAt, setResumeAt] = useState(0);
  const [limit, setLimit] = useState(24);
  const generation = useRef(0);
  const now = useMinuteClock();
  const today = omskToday(now),
    minute = omskMinute(now);
  const week = monday(day);
  const weeks = weekRange(range.from, range.to);
  useEffect(
    () => () => {
      generation.current++;
    },
    [],
  );
  useEffect(() => {
    if (!resumeAt) return;
    const id = setTimeout(
      () => setResumeAt(0),
      Math.max(0, resumeAt - Date.now()),
    );
    return () => clearTimeout(id);
  }, [resumeAt]);
  function stop() {
    generation.current++;
    setRunning(false);
  }
  function reset() {
    stop();
    setPages([]);
    setLimit(24);
    setStarted(false);
  }
  function period(next: typeof range) {
    reset();
    setRange(next);
  }
  function change(index: number, key: string) {
    reset();
    const next = [...ids];
    if (key === ids[1 - index]) next[1 - index] = ids[index];
    next[index] = key;
    setIds(next);
    setFilter('all');
    setTerm('');
  }
  const missed: string[] = [];
  const issues: string[] = [];
  const results: Hit[] = [];
  let saved = 0;
  for (const page of pages) {
    const rows = page.rows.map((r) => ({
      ...r,
      snapshot: usableSnapshot(r.snapshot, page.week, now.getTime()),
    }));
    const missing = rows.filter((r) => comparisonIssue(r));
    if (missing.length) {
      missed.push(page.week);
      issues.push(
        dateLabel(page.week) +
          ' · ' +
          missing
            .map(
              (r) =>
                selectionLabel(r.selection) +
                (comparisonIssue(r) === 'subgroup' ? ' (подгруппа)' : ''),
            )
            .join(', '),
      );
      continue;
    }
    if (rows.some((r) => r.error || r.snapshot?.stale)) saved++;
    for (let i = 0; i < 7; i++) {
      const date = addDays(page.week, i);
      if (date >= range.from && date <= range.to)
        results.push(...matches(rows, date, minimum));
    }
  }
  const pending = weeks.filter((w) => !pages.some((p) => p.week === w));
  async function search() {
    if (!weeks.length || running || resumeAt > Date.now()) return;
    const id = ++generation.current;
    setStarted(true);
    setRunning(true);
    const queue = pending.length ? pending : missed.length ? missed : weeks;
    const pivot = queue.findIndex((w) => w >= week);
    const order =
      pivot < 0 ? queue : [...queue.slice(pivot), ...queue.slice(0, pivot)];
    try {
      for (const date of order) {
        const page = await plannerWeek(client, pair, date);
        if (id !== generation.current) return;
        setPages((previous) => [
          ...previous.filter((p) => p.week !== date),
          page,
        ]);
        if (page.retryAt > Date.now()) {
          setResumeAt(page.retryAt);
          break;
        }
      }
    } finally {
      if (id === generation.current) setRunning(false);
    }
  }
  const query = term.toLocaleLowerCase().trim();
  const upcoming = (h: Hit) =>
    h.date > day ||
    (h.date === day && (day !== today || h.interval.end > minute));
  const hits = results
    .filter(
      (h) =>
        (filter === 'all' || filter === h.kind) &&
        (h.title + ' ' + h.details).toLocaleLowerCase().includes(query),
    )
    .sort(
      (a, b) =>
        Number(upcoming(b)) - Number(upcoming(a)) ||
        a.date.localeCompare(b.date) ||
        a.interval.start - b.interval.start,
    );
  const checked = pages.length - missed.length;
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Content className="planner-dialog" showCloseButton={false}>
        <div className="planner-head">
          <Dialog.Title>Пересечения</Dialog.Title>
          <button type="button" className="planner-add" onClick={add}>
            + Расписание
          </button>
          <Dialog.Close aria-label="Закрыть пересечения">
            <Icon name="close" />
          </Dialog.Close>
        </div>
        <Dialog.Description className="sr-only">
          Сравни две группы или найди преподавателя по опубликованным занятиям.
          Время омское.
        </Dialog.Description>
        <div className="planner-fields">
          {ids.map((key, i) => (
            <label key={i}>
              {i ? 'С чем сравнить' : 'Расписание'}
              <select value={key} onChange={(e) => change(i, e.target.value)}>
                {groups.map((g) => (
                  <option key={scheduleKey(g)} value={scheduleKey(g)}>
                    {selectionLabel(g)}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <div className="planner-period">
          <button
            type="button"
            onClick={() => period({ from: week, to: addDays(week, 6) })}
            aria-pressed={range.from === week && range.to === addDays(week, 6)}
          >
            Неделя
          </button>
          <button
            type="button"
            onClick={() => period(semester(day))}
            aria-pressed={
              range.from === semester(day).from && range.to === semester(day).to
            }
          >
            Семестр
          </button>
          <span>Омск · до 31 недели</span>
        </div>
        <div className="planner-fields">
          <label>
            С
            <input
              type="date"
              value={range.from}
              onChange={(e) => period({ ...range, from: e.target.value })}
            />
          </label>
          <label>
            По
            <input
              type="date"
              value={range.to}
              onChange={(e) => period({ ...range, to: e.target.value })}
            />
          </label>
        </div>
        <div className="planner-fields">
          <select
            aria-label="Вид пересечения"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value as Filter);
              setLimit(24);
            }}
          >
            {Object.entries(filters)
              .filter(([id]) => id !== 'visits' || visits)
              .map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                  {id === 'free' && minimum > 0
                    ? ' · от ' + minimum + ' мин'
                    : ''}
                </option>
              ))}
          </select>
          <input
            type="search"
            placeholder="ФИО, предмет, аудитория"
            aria-label="Фильтр результатов"
            value={term}
            onChange={(e) => {
              setTerm(e.target.value);
              setLimit(24);
            }}
          />
        </div>
        <p className="planner-tip">
          {filter === 'visits'
            ? 'До 10 минут до или после очной пары в перерыве группы. Преподаватель может уйти или прийти позже.'
            : visits
              ? 'Видны только учебные занятия. Окно не подтверждает доступность преподавателя.'
              : filter === 'shared'
                ? 'Только занятия с одним идентификатором и совпадающими данными.'
                : 'Для поиска у аудитории выбери группу и преподавателя.'}
        </p>
        <div className="planner-progress">
          <div role="status">
            {!weeks.length
              ? 'Укажи даты по порядку, до 217 дней.'
              : !started
                ? 'Недель для проверки · ' + weeks.length
                : 'Проверено ' +
                  checked +
                  ' из ' +
                  weeks.length +
                  ' · найдено ' +
                  hits.length}
            {started && (
              <progress
                value={pages.length}
                max={weeks.length}
                aria-label="Обработано недель"
              />
            )}
          </div>
          {running ? (
            <Button variant="secondary" onClick={stop}>
              Остановить
            </Button>
          ) : (
            <Button onClick={search} disabled={!weeks.length || resumeAt > 0}>
              {!started
                ? 'Найти'
                : pending.length
                  ? 'Продолжить'
                  : missed.length
                    ? 'Повторить пропуски'
                    : 'Обновить'}
            </Button>
          )}
        </div>
        {!!resumeAt && (
          <p role="status">
            Источник просит паузу. Продолжить можно после{' '}
            {new Date(resumeAt).toLocaleTimeString('ru-RU', {
              timeZone: 'Asia/Omsk',
            })}
            .
          </p>
        )}
        {!!saved && (
          <p className="planner-tip">
            Сохранённые данные · недель {saved}. Возможны изменения.
          </p>
        )}
        {!!issues.length && (
          <details className="planner-missing">
            <summary>Без данных · {issues.length} нед.</summary>
            {issues.map((t) => (
              <div key={t}>{t}</div>
            ))}
          </details>
        )}
        {started && (
          <div className="planner-results">
            {!hits.length && checked > 0 && !running && (
              <p className="planner-tip">
                По этим условиям совпадений в проверенных неделях нет.
              </p>
            )}
            {hits.length > 0 && !upcoming(hits[0]) && (
              <p className="planner-tip">Совпадения до выбранного времени</p>
            )}
            {hits.slice(0, limit).map((hit, i) => (
              <article key={hit.date + ':' + hit.interval.start + ':' + i}>
                {i > 0 && upcoming(hits[i - 1]) && !upcoming(hit) && (
                  <p className="earlier-results">Ранее</p>
                )}
                <div className="planner-result-head">
                  <button
                    type="button"
                    onClick={() => openDay(hit.date, ids[0])}
                  >
                    {dateLabel(hit.date)} · {hours(hit.interval)}{' '}
                    <Icon name="right" size={14} />
                  </button>
                  <ShareTime
                    date={hit.date}
                    interval={hit.interval}
                    groups={pair}
                    saved={hit.saved}
                    description={hit.title + ' · ' + hit.details}
                    short
                  />
                </div>
                <strong>
                  {hit.title}
                  {hit.saved && ' · Сохранено'}
                </strong>
                <p>{hit.details}</p>
              </article>
            ))}
            {hits.length > limit && (
              <Button variant="secondary" onClick={() => setLimit(limit + 24)}>
                Показать ещё · {hits.length - limit}
              </Button>
            )}
          </div>
        )}
      </Dialog.Content>
    </Dialog.Root>
  );
}
