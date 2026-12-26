import { useRef, useState, type CSSProperties } from 'react';
import { chipColor, type GroupColors } from '../../../lib/colors.ts';
import { comparisonIssue, lessonsFor } from '../../../lib/domain.ts';
import { formatDay, timeLabel } from '../../../lib/dates.ts';
import {
  scheduleKey,
  selectionKind,
  kindIcon,
  isGroup,
  kindLabel,
} from '../../../lib/schedule-ref.ts';
import { mergeSubgroups, publicSubgroup } from '../../../lib/subgroups.ts';
import { scheduleLabels } from '../../../lib/selection-labels.ts';
import type {
  GroupSchedule,
  ScheduleKind,
  Selection,
  Subgroup,
} from '../../../lib/types.ts';
import Icon from '../../../shared/ui/Icon.tsx';
import ScheduleMenu, {
  type ColumnActions,
} from '../../groups/ui/ScheduleMenu.tsx';
import SubgroupPicker from '../../groups/ui/SubgroupPicker.tsx';
import { useColumnOrder, type MoveColumn } from '../model/use-column-order.ts';
import type { ColumnChange } from '../model/week-board.ts';

const filters: Record<ScheduleKind, string> = {
  group: 'Группы',
  lecturer: 'Преподаватели',
  auditorium: 'Аудитории',
  vuc: 'ВУЦ',
};

export function dayStatus(row: GroupSchedule, day: string) {
  const issue = comparisonIssue(row, day);
  if (issue === 'subgroup') return 'Проверь подгруппу';
  if (issue === 'coverage') return 'Нет данных ВУЦ';
  return issue ? (row.loading ? 'Загрузка…' : 'Нет данных') : '';
}

function focusSearch(input: HTMLInputElement | null) {
  input?.focus();
}

export function WeekColumns({
  rows,
  visible,
  pin,
  personal,
  colors,
  day,
  start,
  end,
  minute,
  change,
  move,
  manage,
  done,
}: {
  rows: GroupSchedule[];
  visible: Selection[];
  pin?: string;
  personal: string;
  colors: GroupColors;
  day: string;
  start: number;
  end: number;
  minute?: number;
  change: (action: ColumnChange) => void;
  move: MoveColumn;
  manage: () => void;
  done?: () => void;
}) {
  const order = useColumnOrder(move, true);
  const [filter, setFilter] = useState<ScheduleKind | 'all'>('all');
  const [search, setSearch] = useState(false);
  const [term, setTerm] = useState('');
  const find = useRef<HTMLButtonElement>(null);
  const label = scheduleLabels(rows);
  const choices = visible.map(scheduleKey);
  const kinds = [...new Set(rows.map((r) => selectionKind(r.selection)))];
  const current = filter !== 'all' && kinds.includes(filter) ? filter : 'all';
  const pinned = rows.find((row) => scheduleKey(row.selection) === pin);
  const ordered = pinned
    ? [pinned, ...rows.filter((row) => row !== pinned)]
    : rows;
  const shown = ordered.filter(
    ({ selection }) =>
      (current === 'all' || current === selectionKind(selection)) &&
      label(selection).toLowerCase().includes(term.trim().toLowerCase()),
  );
  const pct = (t: number) => (100 * (t - start)) / (end - start) + '%';
  const first =
    rows.find((r) => scheduleKey(r.selection) === personal)?.selection ??
    visible[0];
  const time = minute === undefined ? undefined : pct(minute);
  function clear() {
    setTerm('');
    setSearch(false);
    requestAnimationFrame(() => find.current?.focus());
  }
  return (
    <div className="column-list">
      <div className="column-filters">
        {search ? (
          <>
            <Icon name="search" size={16} />
            <input
              type="search"
              placeholder="Найти среди выбранных"
              aria-label="Найти среди выбранных"
              ref={focusSearch}
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  e.stopPropagation();
                  clear();
                }
              }}
            />
            <button onClick={clear} type="button" aria-label="Закрыть фильтр">
              <Icon name="close" size={17} />
            </button>
          </>
        ) : (
          <>
            <div role="group" aria-label="Виды расписаний">
              <button
                type="button"
                aria-pressed={current === 'all'}
                onClick={() => setFilter('all')}
              >
                Все <span>{rows.length}</span>
              </button>
              {kinds.length > 1 &&
                kinds.map((kind) => (
                  <button
                    type="button"
                    aria-pressed={current === kind}
                    key={kind}
                    onClick={() => setFilter(kind)}
                  >
                    {filters[kind]}{' '}
                    <span>
                      {
                        rows.filter(
                          (row) => selectionKind(row.selection) === kind,
                        ).length
                      }
                    </span>
                  </button>
                ))}
            </div>
            <button
              type="button"
              ref={find}
              onClick={() => {
                setFilter('all');
                setSearch(true);
              }}
              aria-label="Найти среди выбранных"
            >
              <Icon name="search" size={16} />
            </button>
          </>
        )}
      </div>
      <div className="column-axis">
        <span role="status">
          В сетке · {choices.length} из {rows.length}
        </span>
        <div aria-hidden="true">
          {Array.from(
            { length: Math.ceil((end - start) / 120) },
            (_, i) => start + i * 120,
          ).map((t) =>
            minute === undefined || Math.abs(minute - t) > 95 ? (
              <span key={t} style={{ left: pct(t) }}>
                {String(t / 60).padStart(2, '0')}
              </span>
            ) : null,
          )}
          {minute !== undefined && (
            <b style={{ left: time }}>{timeLabel(minute)}</b>
          )}
        </div>
      </div>
      <span className="sr-only" role="status">
        {order.announcement}
      </span>
      <div
        {...order.handlers}
        className="column-rows"
        style={{ '--row-count': rows.length } as CSSProperties}
        role="group"
        aria-label={`Расписания на ${formatDay(day, { month: 'long', day: 'numeric' })}`}
      >
        {!shown.length && (
          <p className="p-4 text-xs text-u-muted">Ничего не найдено</p>
        )}
        {shown.map((row) => {
          const s = row.selection,
            key = scheduleKey(s),
            title = label(s);
          const active = choices.includes(key),
            locked = active && choices.length === 1;
          const issue = dayStatus(row, day);
          const lessons = lessonsFor(row).filter((l) => l.date === day);
          const saved = row.snapshot && (row.snapshot.stale || row.error);
          const state =
            issue || (!lessons.length ? 'Нет пар' : saved ? 'Сохранено' : '');
          return (
            <div
              key={key}
              className="column-entry"
              data-sort-key={key}
              data-motion={'row:' + key}
              data-active={active || undefined}
              style={
                { '--source': chipColor(colors[key] ?? 0) } as CSSProperties
              }
            >
              <button
                className="column-pin"
                type="button"
                title={pin === key ? 'Открепить' : 'Закрепить слева'}
                aria-label={`${pin === key ? 'Открепить' : 'Закрепить слева'} ${title}`}
                aria-pressed={pin === key}
                onClick={() => change({ type: 'pin', key })}
              >
                <Icon name="dock" size={15} />
              </button>
              <button
                className="column-pick"
                data-drag-id={key}
                data-drag-label={title}
                aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
                type="button"
                aria-pressed={active}
                aria-disabled={locked}
                aria-label={`${locked ? 'Последняя открытая колонка' : active ? 'Свернуть' : 'Развернуть'} ${title}${state ? ', ' + state : ''}`}
                title={title}
                onClick={() => {
                  if (!locked) change({ type: 'toggle', key });
                }}
              >
                <span className="column-name">
                  {shown.length > 1 && (
                    <span data-grip="" aria-hidden="true">
                      <Icon name="order" size={14} />
                    </span>
                  )}
                  <span>{title}</span>
                </span>
                <span className="column-track" aria-hidden="true">
                  {lessons.map((l, i) => (
                    <i
                      key={i}
                      style={{
                        left: pct(l.start),
                        width: (100 * (l.end - l.start)) / (end - start) + '%',
                      }}
                      data-remote={l.remote || undefined}
                    />
                  ))}
                  {time && (
                    <span className="column-now" style={{ left: time }} />
                  )}
                  {state && (
                    <span className={issue ? 'text-u-warning' : ''}>
                      {issue && <Icon name="alert" size={12} />}
                      {state}
                    </span>
                  )}
                </span>
                <span className="column-check">
                  {active && <Icon name="tick" size={13} />}
                </span>
              </button>
            </div>
          );
        })}
      </div>
      <div className="column-bulk">
        <button
          type="button"
          aria-label="Добавить или убрать расписания"
          title="Добавить или убрать расписания"
          onClick={() => {
            done?.();
            manage();
          }}
        >
          <Icon name="plus" size={16} />
        </button>
        {first && (
          <button
            type="button"
            disabled={choices.length === 1 && choices[0] === scheduleKey(first)}
            onClick={() => change({ type: 'only', key: scheduleKey(first) })}
          >
            <Icon name="fold" size={16} />
            <span>
              Только {personal === scheduleKey(first) ? 'моя' : first.label}
            </span>
          </button>
        )}
        <button
          type="button"
          disabled={choices.length === rows.length}
          onClick={() => change({ type: 'all' })}
        >
          <Icon name="expand" size={16} />
          Показать все
        </button>
      </div>
      {done && (
        <button className="column-done" type="button" onClick={done}>
          К расписанию · {choices.length}
          <Icon name="right" size={16} />
        </button>
      )}
    </div>
  );
}

export interface HeadingActions {
  personal: string;
  spotlightIds: string[];
  onPersonal: (key: string) => void;
  onSpotlight: (key: string) => void;
  onManage: (key: string) => void;
  onRemove: (key: string) => void;
  onSubgroup: (key: string, value?: number) => void;
}

export function ColumnHeading({
  row,
  actions,
  column,
  color,
  catalog,
  day,
}: {
  row: GroupSchedule;
  actions: HeadingActions;
  column?: ColumnActions;
  color: string;
  catalog: Record<number, Subgroup[]>;
  day: string;
}) {
  const s = row.selection,
    key = scheduleKey(s);
  const subgroups = mergeSubgroups(
    isGroup(s) ? (catalog[s.id] ?? []) : [],
    row.snapshot?.data.subgroups ?? [],
  );
  const current = subgroups.find((group) => group.id === s.subgroup);
  const number = s.subgroupNumber ?? (current && publicSubgroup(current.label));
  const mine = key === actions.personal;
  const name = s.label.split(' ');
  const status = dayStatus(row, day);
  const props = {
    label: s.label,
    color,
    column,
    status,
    onSpotlight: () => actions.onSpotlight(key),
    spotlight: actions.spotlightIds.includes(key),
    onManage: () => actions.onManage(key),
    onRemove: () => actions.onRemove(key),
    trigger: (
      <button
        type="button"
        className="board-heading"
        data-drag-id={key}
        data-drag-label={s.label}
        aria-keyshortcuts={column ? 'Alt+ArrowLeft Alt+ArrowRight' : undefined}
        aria-label={`Меню расписания ${s.label}${column?.pinned ? ', закреплено' : ''}${mine ? ', моя группа' : ''}${number ? ', подгруппа ' + number : ''}`}
        title={column ? s.label + ' · Перетащи или нажми Alt + ← / →' : s.label}
      >
        {column && (
          <span data-grip="" aria-hidden="true">
            <Icon name="order" size={14} />
          </span>
        )}
        <strong style={{ color }}>
          {column?.pinned && <Icon name="dock" size={13} />}
          <span>{s.kind === 'lecturer' ? name[0] : s.label}</span>
        </strong>
        <small>
          {row.snapshot && (row.snapshot.stale || row.error) && (
            <Icon name="clock" size={12} />
          )}
          {status ? (
            <span className="text-u-warning">{status}</span>
          ) : isGroup(s) ? (
            <span>
              {mine ? 'Моя · ' : ''}
              {number ? `Подгр. ${number}` : s.subgroup ? 'Подгр.' : 'Все'}
            </span>
          ) : (
            <>
              <Icon name={kindIcon(selectionKind(s))} size={12} />
              <span>
                {s.kind === 'lecturer' && name.length > 1
                  ? name.slice(1).join(' ')
                  : kindLabel(selectionKind(s))}
              </span>
            </>
          )}
          <Icon name="down" size={11} />
        </small>
      </button>
    ),
  };
  return isGroup(s) ? (
    <SubgroupPicker
      {...props}
      groupKey={key}
      personal={mine}
      onPersonal={() => actions.onPersonal(key)}
      subgroups={subgroups}
      value={s.subgroup}
      subgroupNumber={s.subgroupNumber}
      onChange={(n) => actions.onSubgroup(key, n)}
    />
  ) : (
    <ScheduleMenu
      {...props}
      resourceKind={s.kind === 'vuc' ? undefined : s.kind}
    />
  );
}
