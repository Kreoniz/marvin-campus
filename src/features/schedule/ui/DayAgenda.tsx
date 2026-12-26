import { useState, type CSSProperties, type ReactNode } from 'react';
import { Popover } from 'unlikely-ui/popover';
import { Skeleton } from 'unlikely-ui/skeleton';
import {
  agendaIntervals,
  agendaStarts,
  dayAgenda,
  type AgendaEntry,
} from '../../../lib/agenda.ts';
import { formatDay, timeLabel } from '../../../lib/dates.ts';
import { lessonGroupLabel } from '../../../lib/subgroups.ts';
import {
  chipColor,
  lessonColor,
  type GroupColors,
} from '../../../lib/colors.ts';
import type {
  DayResult,
  GroupSchedule,
  Subgroup,
  ScheduleKind,
} from '../../../lib/types.ts';
import Icon from '../../../shared/ui/Icon.tsx';
import {
  supportsPersonalView,
  scheduleKey,
  selectionKind,
  isGroup,
  kindLabel,
  kindIcon,
} from '../../../lib/schedule-ref.ts';
import { participantClasses } from './participant-style.ts';
import { LessonRoom } from '../../resources/LessonResources.tsx';
import LessonPreview from './LessonPreview.tsx';
import { comparisonIssue } from '../../../lib/domain.ts';
import { useResourceInspector } from '../../resources/ResourceInspector.tsx';
import MilitaryInline from '../../resources/MilitaryInline.tsx';
import MilitaryPreview from '../../resources/MilitaryPreview.tsx';
import DayEmpty from './DayEmpty.tsx';
import { isMilitaryPreparation, lessonKind } from '../../../lib/lesson-kind.ts';
import { personalLessons } from '../../../lib/current-lesson.ts';
import { useMinuteClock } from '../../../lib/use-minute-clock.ts';

export function MilitaryAgenda({ date }: { date: string }) {
  const [visited, setVisited] = useState(false);
  return (
    <>
      <MilitaryInline date={date} />
      <details
        className="agenda-military mt-1"
        onToggle={(event) => {
          if (event.currentTarget.open) setVisited(true);
        }}
      >
        <summary className="min-h-11 cursor-pointer rounded-sm py-3 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-u-ink">
          Взвод и документ ВУЦ
        </summary>
        {visited && <MilitaryPreview date={date} entriesMode="hidden" />}
      </details>
    </>
  );
}

interface Props {
  schedules: GroupSchedule[];
  day: string;
  colors: GroupColors;
  subgroupCatalog: Record<number, Subgroup[]>;
  loading: boolean;
  placeholder?: boolean;
  spotlightIds?: string[];
  hiddenKinds?: ScheduleKind[];
  personalGroup?: string;
  foldFriends: boolean;
  comparison?: DayResult;
}

export default function DayAgenda({
  schedules,
  day,
  colors,
  subgroupCatalog,
  loading,
  placeholder = false,
  spotlightIds = [],
  hiddenKinds = [],
  personalGroup,
  foldFriends,
  comparison,
}: Props) {
  const now = useMinuteClock();
  const personal = personalLessons(
    schedules,
    personalGroup,
    hiddenKinds,
    day,
    now,
  );
  const {
    presentation: { label, orderedMembers },
  } = useResourceInspector();
  const entries = dayAgenda(schedules, day)
    .map((entry) => ({ ...entry, members: orderedMembers(entry.members) }))
    .filter((entry) =>
      entry.members.some(
        (member) => !hiddenKinds.includes(selectionKind(member)),
      ),
    );
  const military = hiddenKinds.includes('group')
    ? undefined
    : entries.find(
        (entry) =>
          entry.members.some(isGroup) &&
          isMilitaryPreparation(entry.lesson.subject),
      );
  function renderEntry(entry: AgendaEntry, clock: 'shared' | 'end' | 'range') {
    const { lesson, staleMembers } = entry;
    const kind = lessonKind(lesson.kind);
    const members = entry.members.filter(
      (member) => !hiddenKinds.includes(selectionKind(member)),
    );
    const spotlights = members.filter((member) =>
      spotlightIds.includes(scheduleKey(member)),
    );
    const spotlight = spotlights.length > 0;
    const dimmed = spotlightIds.length > 0 && !spotlight;
    const timing = personal?.label(entry.memberLessons);
    const roomInMembers =
      !lesson.remote &&
      members.some(
        (member) =>
          member.kind === 'auditorium' &&
          member.label.trim() === lesson.room.trim(),
      );
    const singlePlatoon =
      schedules.length === 1 &&
      members[0]?.kind === 'vuc' &&
      !staleMembers.length;
    const participants = members.map((member) => {
      const memberDimmed =
        spotlightIds.length > 0 && !spotlightIds.includes(scheduleKey(member));
      return (
        <span
          key={scheduleKey(member)}
          data-member-id={scheduleKey(member)}
          data-dimmed={memberDimmed ? '' : undefined}
          data-spotlight={
            spotlightIds.includes(scheduleKey(member)) ? '' : undefined
          }
          className={`inline-flex items-center gap-1 rounded-[3px] px-1 py-0.5 text-xs leading-snug ${participantClasses(staleMembers.includes(scheduleKey(member)), memberDimmed)}`}
          style={
            {
              '--chip': lessonColor(
                colors[scheduleKey(member)] ?? 0,
                memberDimmed,
              ),
            } as CSSProperties
          }
        >
          {!isGroup(member) && selectionKind(member) !== 'vuc' && (
            <>
              <Icon name={kindIcon(selectionKind(member))} size={12} />
              {kindLabel(selectionKind(member))}:{' '}
            </>
          )}
          {member.kind === 'vuc'
            ? label(member)
            : lessonGroupLabel(
                member,
                entry.memberLessons[scheduleKey(member)],
                isGroup(member) ? (subgroupCatalog[member.id] ?? []) : [],
              )}
          {staleMembers.includes(scheduleKey(member)) && (
            <>
              <Icon name="clock" size={11} />
              <span className="sr-only"> — сохранённые данные</span>
            </>
          )}
        </span>
      );
    });
    return (
      <li
        key={entry.identity}
        className={`agenda-entry relative ${entry.members.every((member) => member.kind === 'vuc') ? '' : 'motion-safe:animate-lesson-appear'}`}
        data-agenda-id={entry.identity}
        data-spotlight={spotlight ? '' : undefined}
        data-dimmed={dimmed ? '' : undefined}
        data-lesson-timing={timing}
      >
        {clock === 'end' && (
          <span className="agenda-end absolute right-full top-1/2 w-(--agenda-gutter) -translate-y-1/2 text-[11px] leading-4 whitespace-nowrap text-u-muted tabular-nums">
            <span className="sr-only">С {timeLabel(lesson.start)} </span>до{' '}
            <time>{timeLabel(lesson.end)}</time>
          </span>
        )}
        <article
          data-resource-kind={
            members.length === 1 ? selectionKind(members[0]) : undefined
          }
          style={
            members.length === 1
              ? ({
                  '--chip': lessonColor(
                    colors[scheduleKey(members[0])] ?? 0,
                    dimmed,
                  ),
                } as CSSProperties)
              : undefined
          }
          className={`relative min-w-0 px-2 py-1 ${members.length === 1 && ['lecturer', 'auditorium'].includes(selectionKind(members[0])) ? `resource-card resource-${selectionKind(members[0])}` : ''} motion-safe:transition-colors motion-safe:duration-300 motion-safe:ease-out ${timing === 'Далее' ? 'border-s-2 border-u-selection-border bg-u-selection text-u-selection-ink' : dimmed ? 'bg-u-surface text-u-muted' : 'bg-u-raised'} ${lesson.remote ? 'remote-lesson border-2 border-dashed border-u-muted' : ''}`}
        >
          {spotlight && (
            <span className="sr-only">
              Подсветка: {spotlights.map((member) => member.label).join(', ')}.
            </span>
          )}
          <div className="agenda-main flex items-start justify-between gap-2">
            <h4 className="m-0 min-w-0 text-sm leading-snug font-bold wrap-anywhere">
              <Popover.Root>
                <Popover.Trigger
                  render={
                    <button
                      type="button"
                      aria-label={`Подробности занятия «${lesson.subject || 'Занятие'}»`}
                      className="min-h-6 max-w-full cursor-pointer rounded-sm border-0 bg-transparent p-0 text-left text-inherit underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-u-ink"
                    />
                  }
                >
                  {lesson.subject || 'Занятие'}
                </Popover.Trigger>
                <LessonPreview entry={entry} />
              </Popover.Root>
            </h4>
            {!roomInMembers && (
              <span className="max-w-[42%] shrink-0 pt-0.5 text-right text-sm leading-snug font-bold wrap-anywhere">
                <LessonRoom lesson={lesson} includeBuilding />
              </span>
            )}
          </div>
          <div className="agenda-meta flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            {clock === 'range' && (
              <span className="text-xs font-semibold tabular-nums">
                {timeLabel(lesson.start)}–{timeLabel(lesson.end)}
              </span>
            )}
            {!singlePlatoon && participants}
            {kind && (
              <span className="text-[11px] text-u-muted" title={kind.title}>
                {singlePlatoon ? (
                  kind.title
                ) : (
                  <>
                    <span aria-hidden="true">{kind.label}</span>
                    <span className="sr-only">{kind.title}</span>
                  </>
                )}
              </span>
            )}
            {timing && (
              <span className="text-xs font-semibold">
                {timing}
                {timing === 'Далее' && personal?.move && ` · ${personal.move}`}
              </span>
            )}
            {!!lesson.metadataWarnings?.length && (
              <span
                className="text-xs text-u-warning"
                title="Есть пояснения к данным"
              >
                <Icon name="info" size={12} />
                <span className="sr-only">Есть пояснения к данным</span>
              </span>
            )}
          </div>
          {entry === military && <MilitaryAgenda date={lesson.date} />}
        </article>
      </li>
    );
  }
  const focus =
    personalGroup &&
    !military &&
    !spotlightIds.length &&
    supportsPersonalView(schedules.map((row) => row.selection)) &&
    schedules.every(
      (row) => !comparisonIssue(row, day) && !row.error && !row.snapshot?.stale,
    )
      ? personalGroup
      : undefined;
  const timeline = [
    ...agendaStarts(agendaIntervals(entries, focus, foldFriends)).map(
      (interval) => ({
        kind: 'lessons' as const,
        at: interval.start,
        interval,
      }),
    ),
    ...(comparison?.free ?? []).map((range) => ({
      kind: 'free' as const,
      at: range.start,
      range,
    })),
    ...(comparison?.presence ?? []).map((range) => ({
      kind: 'presence' as const,
      at: range.end,
      range,
    })),
  ].sort(
    (a, b) =>
      a.at - b.at ||
      Number(a.kind === 'lessons') - Number(b.kind === 'lessons'),
  );
  return (
    <section
      className="day-agenda mx-auto w-full min-w-0 max-w-[920px] px-3 py-1 compact:px-4"
      data-group-list={
        schedules.length > 1 &&
        schedules.every((row) => isGroup(row.selection)) &&
        !military
          ? ''
          : undefined
      }
      aria-label={`Список занятий на ${formatDay(day, { day: 'numeric', month: 'long' })}`}
      aria-busy={loading}
    >
      {placeholder ||
      (loading && !schedules.some((group) => group.snapshot)) ? (
        <div className="grid gap-2 py-2" aria-label="Загружаем занятия">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-13 w-full" />
          ))}
        </div>
      ) : entries.length ? (
        <ol className="m-0 list-none divide-y divide-u-line-soft p-0">
          {timeline.map((row) => {
            if (row.kind !== 'lessons') {
              const { start, end } = row.range;
              const activeBreak =
                row.kind === 'free' &&
                personal &&
                start <= personal.minute &&
                personal.minute < end &&
                !schedules.some((row) => row.error || row.snapshot?.stale);
              return (
                <li
                  key={`${row.kind}:${start}:${end}`}
                  className={`flex flex-wrap items-baseline gap-x-2 gap-y-0.5 px-1 py-1 text-xs ${row.kind === 'presence' ? 'justify-between text-u-ink' : 'pl-[4.05rem] text-u-muted'}`}
                  data-comparison-row={row.kind}
                >
                  <span>
                    {row.kind === 'presence'
                      ? focus && schedules.length > 2
                        ? 'Все в вузе по расписанию'
                        : 'В вузе вместе'
                      : activeBreak && personal
                        ? `Окно · ещё ${end - personal.minute} мин`
                        : focus && schedules.length > 2
                          ? 'Окно у всех'
                          : 'Общее окно'}
                  </span>
                  <strong className="font-semibold whitespace-nowrap tabular-nums">
                    <time>{timeLabel(start)}</time>–
                    <time>{timeLabel(end)}</time>
                  </strong>
                </li>
              );
            }
            const { interval } = row;
            return (
              <li
                key={interval.start}
                className="agenda-interval grid grid-cols-[var(--agenda-gutter)_minmax(0,1fr)] items-start [--agenda-gutter:4.05rem]"
              >
                <h3 className="m-0 pt-2 text-[13px] leading-4 font-bold tabular-nums">
                  <time>{timeLabel(interval.start)}</time>
                  {interval.end !== undefined && (
                    <>
                      <span className="sr-only">–</span>
                      <time className="block text-xs font-normal text-u-muted">
                        {timeLabel(interval.end)}
                      </time>
                    </>
                  )}
                </h3>
                <ol className="agenda-rows relative m-0 list-none divide-y divide-u-line-soft p-0">
                  {interval.entries.map((entry) =>
                    renderEntry(
                      entry,
                      interval.end === undefined ? 'end' : 'shared',
                    ),
                  )}
                </ol>
                {!!interval.others.length && (
                  <OtherLessons
                    key={day}
                    entries={interval.others}
                    colors={colors}
                    renderEntry={renderEntry}
                  />
                )}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="my-5 text-sm text-u-muted" role="status">
          <DayEmpty schedules={schedules} day={day} hiddenKinds={hiddenKinds} />
        </p>
      )}
    </section>
  );
}

function OtherLessons({
  entries,
  colors,
  renderEntry,
}: {
  entries: AgendaEntry[];
  colors: GroupColors;
  renderEntry: (entry: AgendaEntry, clock: 'range') => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const { schedules } = useResourceInspector();
  const ids = schedules
    .map((row) => scheduleKey(row.selection))
    .filter((id) => entries.some((e) => e.memberLessons[id]));
  return (
    <details
      className="col-start-2"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 rounded px-2 text-xs text-u-muted hover:bg-u-well focus-visible:outline-2 focus-visible:outline-u-ink">
        {ids.map((id) => (
          <span
            key={id}
            className="size-2 shrink-0 rounded-sm"
            style={{ backgroundColor: chipColor(colors[id] ?? 0) }}
          />
        ))}
        <span className="mr-auto ml-1">
          {ids.length === 1
            ? entries[0].members[0].label
            : `Ещё ${ids.length} группы`}{' '}
          в это время
        </span>
        <span className={open ? 'rotate-180' : ''}>
          <Icon name="down" size={14} />
        </span>
      </summary>
      {open && (
        <ol className="m-0 list-none divide-y divide-u-line-soft p-0 motion-safe:animate-lesson-appear">
          {entries.map((e) => renderEntry(e, 'range'))}
        </ol>
      )}
    </details>
  );
}
