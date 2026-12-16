import { useState, type ReactNode } from 'react';
import { Popover } from 'unlikely-ui/popover';
import type { ComparisonView } from '../../comparison/model/use-comparison.ts';
import MobileDayNav from '../../comparison/ui/MobileDayNav.tsx';
import { personalLessons } from '../../../lib/current-lesson.ts';
import { useMinuteClock } from '../../../lib/use-minute-clock.ts';
import { agendaIntervals, dayAgenda } from '../../../lib/agenda.ts';
import { compareDay, comparisonIssue } from '../../../lib/domain.ts';
import {
  addDays,
  formatDay,
  omskToday,
  timeLabel,
} from '../../../lib/dates.ts';
import { chipColor, type GroupColors } from '../../../lib/colors.ts';
import { isGroup, scheduleKey } from '../../../lib/schedule-ref.ts';
import { selectionLabel, lessonGroupLabel } from '../../../lib/subgroups.ts';
import type { GroupSchedule, Subgroup } from '../../../lib/types.ts';
import { isMilitaryPreparation, lessonKind } from '../../../lib/lesson-kind.ts';
import Icon from '../../../shared/ui/Icon.tsx';
import LessonPreview from './LessonPreview.tsx';
import { MilitaryAgenda } from './DayAgenda.tsx';
import DayEmpty from './DayEmpty.tsx';

interface Props {
  view: ComparisonView;
  schedules: GroupSchedule[];
  colors: GroupColors;
  subgroupCatalog: Record<number, Subgroup[]>;
  personalGroup: string;
  onPersonal: (id: string) => void;
  onToday: () => void;
  search: ReactNode;
  onSearch: () => void;
}

const friendPreference = 'campus-week-friend';
function savedFriend() {
  try {
    return localStorage.getItem(friendPreference) ?? '';
  } catch {
    return '';
  }
}

export default function PersonalWeek({
  view,
  schedules,
  colors,
  subgroupCatalog,
  personalGroup,
  onPersonal,
  onToday,
  search,
  onSearch,
}: Props) {
  const [friendKey, setFriendKey] = useState(savedFriend);
  const [pair, setPair] = useState('');
  const groups = schedules.filter((s) => isGroup(s.selection));
  const mine =
    groups.find((g) => scheduleKey(g.selection) === personalGroup) ??
    (groups.length === 1 ? groups[0] : undefined);
  const friends = groups.filter((g) => g !== mine);
  const friend =
    friends.find((g) => scheduleKey(g.selection) === friendKey) ?? friends[0];
  const selected = mine ? scheduleKey(mine.selection) : '';
  const other = friend ? scheduleKey(friend.selection) : '';
  const comparing = !!mine && !!friend && pair === selected + '|' + other;
  const rows = mine ? (comparing ? [mine, friend] : [mine]) : [];
  function addFriend() {
    if (selected !== personalGroup) onPersonal(selected);
    onSearch();
  }
  function compare(id: string) {
    setFriendKey(id);
    setPair(selected + '|' + id);
    try {
      localStorage.setItem(friendPreference, id);
    } catch {}
  }
  const now = useMinuteClock();
  const today = omskToday(now);
  const ownTiming = personalLessons(rows, selected, [], today, now);
  const subgroups = mine
    ? (subgroupCatalog[Number(mine.selection.id)] ?? [])
    : [];
  const dates = Array.from({ length: 7 }, (_, i) => addDays(view.week, i));
  const entries = dates.map((date) => dayAgenda(rows, date));
  const unavailable = rows.filter((row) => comparisonIssue(row, view.day));
  const saved = rows.some(
    (row) => row.snapshot && (row.snapshot.stale || row.error),
  );
  return (
    <section
      className="personal-week mx-auto max-w-[780px]"
      aria-label="Моя неделя"
    >
      <div className="flex items-center gap-1 border-b border-u-line-soft px-2">
        <select
          aria-label="Моя группа"
          className="mr-auto min-h-11 min-w-0 max-w-[36%] cursor-pointer truncate border-0 bg-u-surface text-sm font-bold text-u-ink"
          value={selected}
          onChange={(event) => {
            const value = event.target.value;
            if (value.startsWith('subgroup-')) {
              view.subgroup(selected, Number(value.slice(9)) || undefined);
              return;
            }
            setPair('');
            onPersonal(value);
          }}
        >
          {!mine && (
            <option value="" disabled>
              Моя группа
            </option>
          )}
          {groups.map(({ selection }) => (
            <option key={scheduleKey(selection)} value={scheduleKey(selection)}>
              {selectionLabel(selection)}
            </option>
          ))}
          {mine && !!subgroups.length && (
            <optgroup label="Моя подгруппа">
              <option value="subgroup-all">Все подгруппы</option>
              {subgroups.map((s) => (
                <option key={s.id} value={'subgroup-' + s.id}>
                  {s.label}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        {mine && (
          <button
            type="button"
            className="flex min-h-11 min-w-0 cursor-pointer items-center gap-1 rounded-u-control px-2 text-xs font-medium text-u-selection-ink hover:bg-u-well"
            aria-pressed={comparing}
            onClick={() =>
              comparing ? setPair('') : friend ? compare(other) : addFriend()
            }
          >
            <Icon name={comparing ? 'close' : 'groups'} size={15} />
            <span className="max-w-[35vw] truncate">
              {comparing
                ? 'Только моя группа'
                : friend
                  ? 'Сравнить с ' + selectionLabel(friend.selection)
                  : 'Добавить друга'}
            </span>
          </button>
        )}
        {mine && friends.length > 1 && (
          <label className="relative grid size-10 shrink-0 place-items-center rounded-u-control hover:bg-u-well focus-within:outline-2">
            <Icon name="down" size={15} />
            <select
              className="absolute inset-0 w-full cursor-pointer bg-u-surface text-u-ink opacity-0"
              aria-label="С кем сравнить"
              value={other}
              onChange={(e) => compare(e.target.value)}
            >
              {friends.map(({ selection }) => (
                <option
                  key={scheduleKey(selection)}
                  value={scheduleKey(selection)}
                >
                  {selectionLabel(selection)}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="shrink-0 compact:[&_.add-group]:size-11 compact:[&_.add-group]:p-0">
          {search}
        </div>
      </div>
      {!mine ? (
        <div className="p-4">
          <h2 className="mb-3 text-base">Какая группа твоя?</h2>
          {groups.map(({ selection }) => (
            <button
              type="button"
              className="mr-2 mb-2 min-h-11 cursor-pointer rounded-u-control border border-u-line px-3"
              key={scheduleKey(selection)}
              onClick={() => onPersonal(scheduleKey(selection))}
            >
              {selectionLabel(selection)}
            </button>
          ))}
          {!groups.length && (
            <button
              type="button"
              className="min-h-11 cursor-pointer underline"
              onClick={onSearch}
            >
              Найти группу
            </button>
          )}
        </div>
      ) : (
        <>
          <MobileDayNav
            view={view}
            opening={false}
            onToday={onToday}
            counts={entries.map((items, index) =>
              rows.some((row) => comparisonIssue(row, dates[index]))
                ? undefined
                : items.length,
            )}
          />
          <div className="px-3">
            {!!unavailable.length && (
              <p role="status" className="my-2 text-xs text-u-muted">
                {unavailable
                  .map(
                    (row) =>
                      selectionLabel(row.selection) +
                      ' · ' +
                      (row.loading
                        ? 'Загрузка пар…'
                        : comparisonIssue(row, view.day) === 'subgroup'
                          ? 'Подгруппа не определена'
                          : 'Нет данных'),
                  )
                  .join(' / ')}
              </p>
            )}
            {saved && (
              <p role="status" className="my-2 text-xs text-u-muted">
                Показано сохранённое расписание
              </p>
            )}
            {dates.map((date, index) => {
              if (date < view.day) return null;
              const result = comparing ? compareDay(rows, date) : undefined;
              const intervals = agendaIntervals(entries[index], selected);
              const military = entries[index].find((e) =>
                isMilitaryPreparation(e.lesson.subject),
              );
              return (
                <section key={date} data-personal-day={date}>
                  <h2 className="mt-3 mb-1 flex items-center justify-between text-[15px] font-bold first-letter:uppercase">
                    <span className="first-letter:uppercase">
                      {formatDay(date, {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                      })}
                    </span>
                    {date === today && (
                      <span className="text-xs font-medium text-u-selection-ink">
                        Сегодня
                      </span>
                    )}
                  </h2>
                  {result?.complete && intervals.length > 0 && (
                    <div className="my-2 flex items-center gap-1 rounded-u-control bg-u-selection px-2 py-1.5 text-xs text-u-selection-ink">
                      <Icon name="groups" size={14} />
                      {result.presence.length
                        ? 'В вузе вместе'
                        : 'Нет общего времени в вузе'}
                      <strong className="ml-auto">
                        {result.presence
                          .map(
                            (r) => timeLabel(r.start) + '–' + timeLabel(r.end),
                          )
                          .join(', ')}
                      </strong>
                    </div>
                  )}
                  {!intervals.length && (
                    <p className="my-2 text-sm text-u-muted">
                      <DayEmpty day={date} schedules={rows} />
                    </p>
                  )}
                  {intervals.map(({ start, end, entries: items }) => (
                    <div
                      key={start + '-' + end}
                      className="flex items-start gap-3 border-b border-u-line-soft py-2"
                    >
                      <div className="w-10 shrink-0 pt-1 text-[13px] font-semibold tabular-nums">
                        {timeLabel(start)}
                        <span className="block text-xs font-normal text-u-muted">
                          {timeLabel(end)}
                        </span>
                      </div>
                      <div className="grid min-w-0 flex-1 gap-1.5">
                        {items.map((entry) => {
                          const { lesson, members } = entry;
                          const labels = members
                            .map((s) =>
                              lessonGroupLabel(
                                s,
                                entry.memberLessons[scheduleKey(s)],
                                subgroupCatalog[Number(s.id)] ?? [],
                              ),
                            )
                            .join(' + ');
                          const color =
                            members.length > 1
                              ? 'var(--u-selection-border)'
                              : chipColor(colors[scheduleKey(members[0])] ?? 0);
                          const next =
                            ownTiming?.label(entry.memberLessons) === 'Далее';
                          const teacher =
                            lesson.teacher ||
                            lesson.teachers?.map((t) => t.label).join(', ');
                          return (
                            <div key={entry.identity} className="min-w-0">
                              <Popover.Root>
                                <Popover.Trigger
                                  className={`flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-sm border-0 py-0.5 pr-1 text-left hover:bg-u-well focus-visible:outline-2 ${comparing ? 'border-l-2 pl-2.5' : ''} ${next ? 'bg-u-selection text-u-selection-ink px-2' : 'bg-transparent'}`}
                                  style={{
                                    borderLeftColor: color,
                                  }}
                                >
                                  <span className="min-w-0">
                                    <strong className="block text-sm leading-[18px] wrap-anywhere">
                                      {lesson.subject}
                                    </strong>
                                    <span className="mt-0.5 block text-xs text-u-muted wrap-anywhere">
                                      {[
                                        comparing ||
                                        labels !==
                                          selectionLabel(mine.selection)
                                          ? labels
                                          : '',
                                        teacher,
                                        lessonKind(lesson.kind)?.label ??
                                          lesson.kind,
                                      ]
                                        .filter(Boolean)
                                        .join(' · ')}
                                    </span>
                                  </span>
                                  <b className="max-w-[34%] shrink-0 text-right text-[15px] wrap-anywhere">
                                    {lesson.remote
                                      ? 'Онлайн'
                                      : lesson.room || '—'}
                                  </b>
                                </Popover.Trigger>
                                <LessonPreview entry={entry} groups={labels} />
                              </Popover.Root>
                              {entry === military && (
                                <MilitaryAgenda date={date} />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </section>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
