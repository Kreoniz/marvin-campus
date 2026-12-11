import { useState, type CSSProperties } from 'react';
import { Popover } from 'unlikely-ui/popover';
import { Skeleton } from 'unlikely-ui/skeleton';
import { agendaIntervals, dayAgenda } from '../../../lib/agenda.ts';
import { formatDay, timeLabel } from '../../../lib/dates.ts';
import { lessonGroupLabel } from '../../../lib/subgroups.ts';
import { lessonColor, type GroupColors } from '../../../lib/colors.ts';
import type {
  DayResult,
  GroupSchedule,
  Subgroup,
  ScheduleKind,
} from '../../../lib/types.ts';
import Icon from '../../../shared/ui/Icon.tsx';
import {
  scheduleKey,
  selectionKind,
  isGroup,
  kindLabel,
  kindIcon,
} from '../../../lib/schedule-ref.ts';
import { participantClasses } from './participant-style.ts';
import {
  LessonRoom,
  LessonTeachers,
  LessonTeacherSources,
} from '../../resources/LessonResources.tsx';
import LessonDocument from '../../resources/LessonDocument.tsx';
import { scheduleLabels } from '../../../lib/selection-labels.ts';
import MilitaryInline from '../../resources/MilitaryInline.tsx';
import MilitaryPreview from '../../resources/MilitaryPreview.tsx';
import DayEmpty from './DayEmpty.tsx';
import { isMilitaryPreparation, lessonKind } from '../../../lib/lesson-kind.ts';
import { currentOrNextLessons } from '../../../lib/current-lesson.ts';
import { lessonKey } from '../../../lib/domain.ts';
import { useMinuteClock } from '../../../lib/use-minute-clock.ts';

function MilitaryAgenda({ date }: { date: string }) {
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
  comparison,
}: Props) {
  const now = useMinuteClock();
  const personal = personalGroup
    ? schedules.find((row) => scheduleKey(row.selection) === personalGroup)
    : schedules.length === 1
      ? schedules[0]
      : undefined;
  const personalTiming =
    personal && !hiddenKinds.includes(selectionKind(personal.selection))
      ? currentOrNextLessons([personal], day, now)
      : undefined;
  const personalKey = personal && scheduleKey(personal.selection);
  const nextLessons = new Set(personalTiming?.nextLessons.map(lessonKey));
  const currentLessons = new Set(
    personalTiming?.state === 'lesson' && !nextLessons.size
      ? personalTiming.lessons.map(lessonKey)
      : [],
  );
  const label = scheduleLabels(schedules);
  const order = new Map(
    schedules.map((row, index) => [scheduleKey(row.selection), index]),
  );
  const entries = dayAgenda(schedules, day)
    .map((entry) => ({
      ...entry,
      members: entry.members
        .slice()
        .sort(
          (a, b) =>
            (order.get(scheduleKey(a)) ?? Infinity) -
            (order.get(scheduleKey(b)) ?? Infinity),
        ),
    }))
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
  const timeline = [
    ...agendaIntervals(entries).map((interval) => ({
      kind: 'lessons' as const,
      at: interval.start,
      interval,
    })),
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
      className="day-agenda px-3 py-1 compact:px-4"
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
              return (
                <li
                  key={`${row.kind}:${start}:${end}`}
                  className={`flex flex-wrap items-baseline gap-x-2 gap-y-0.5 px-1 py-1 text-xs ${row.kind === 'presence' ? 'justify-between text-u-ink' : 'pl-[4.05rem] text-u-muted'}`}
                  data-comparison-row={row.kind}
                >
                  <span>
                    {row.kind === 'presence' ? 'В вузе вместе' : 'Общее окно'}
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
                key={`${interval.start}:${interval.end}`}
                className="agenda-interval grid grid-cols-[3.55rem_minmax(0,1fr)] items-start gap-2"
              >
                <h3 className="m-0 pt-3 text-xs leading-tight font-semibold tabular-nums">
                  <time>{timeLabel(interval.start)}</time>
                  <span className="sr-only">–</span>
                  <time className="block font-normal text-u-muted">
                    {timeLabel(interval.end)}
                  </time>
                </h3>
                <ol className="m-0 list-none divide-y divide-u-line-soft p-0">
                  {interval.entries.map((entry) => {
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
                    const ownLessons = personalKey
                      ? (entry.memberLessons[personalKey] ?? [])
                      : [];
                    const timing = ownLessons.some((item) =>
                      nextLessons.has(lessonKey(item)),
                    )
                      ? 'Далее'
                      : ownLessons.some((item) =>
                            currentLessons.has(lessonKey(item)),
                          )
                        ? 'Сейчас'
                        : undefined;
                    const roomInMembers =
                      !lesson.remote &&
                      members.some(
                        (member) =>
                          member.kind === 'auditorium' &&
                          member.label.trim() === lesson.room.trim(),
                      );
                    const participants = members.map((member) => {
                      const memberDimmed =
                        spotlightIds.length > 0 &&
                        !spotlightIds.includes(scheduleKey(member));
                      return (
                        <span
                          key={scheduleKey(member)}
                          data-member-id={scheduleKey(member)}
                          data-dimmed={memberDimmed ? '' : undefined}
                          data-spotlight={
                            spotlightIds.includes(scheduleKey(member))
                              ? ''
                              : undefined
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
                          {!isGroup(member) &&
                            selectionKind(member) !== 'vuc' && (
                              <>
                                <Icon
                                  name={kindIcon(selectionKind(member))}
                                  size={12}
                                />
                                {kindLabel(selectionKind(member))}:{' '}
                              </>
                            )}
                          {member.kind === 'vuc'
                            ? label(member)
                            : lessonGroupLabel(
                                member,
                                entry.memberLessons[scheduleKey(member)],
                                isGroup(member)
                                  ? (subgroupCatalog[member.id] ?? [])
                                  : [],
                              )}
                          {staleMembers.includes(scheduleKey(member)) && (
                            <>
                              <Icon name="clock" size={11} />
                              <span className="sr-only">
                                {' '}
                                — сохранённые данные
                              </span>
                            </>
                          )}
                        </span>
                      );
                    });
                    const metadata = (
                      <>
                        {(lesson.audiences?.length || lesson.audience) && (
                          <p className="mt-1 mb-0 text-xs leading-snug wrap-anywhere">
                            {lesson.audiences?.join('; ') || lesson.audience}
                          </p>
                        )}
                        {lesson.metadataWarnings?.map((warning) => (
                          <p
                            className="mt-1 mb-0 text-xs text-u-muted"
                            key={warning}
                          >
                            {warning}
                          </p>
                        ))}
                        <p className="mt-1 mb-0 text-xs leading-snug text-u-muted wrap-anywhere">
                          {lesson.kind || 'Тип занятия не указан'}
                          {(lesson.teacher || lesson.teachers?.length) && (
                            <span className="agenda-teacher">
                              {' '}
                              · <LessonTeachers lesson={lesson} />
                            </span>
                          )}
                        </p>
                        <LessonTeacherSources entry={entry} />
                        <LessonDocument lesson={lesson} />
                      </>
                    );
                    return (
                      <li
                        key={entry.identity}
                        className={`agenda-entry ${entry.members.every((member) => member.kind === 'vuc') ? '' : 'motion-safe:animate-lesson-appear'}`}
                        data-agenda-id={entry.identity}
                        data-spotlight={spotlight ? '' : undefined}
                        data-dimmed={dimmed ? '' : undefined}
                        data-lesson-timing={timing}
                      >
                        <article
                          data-resource-kind={
                            members.length === 1
                              ? selectionKind(members[0])
                              : undefined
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
                          className={`relative min-w-0 px-2 py-1 ${members.length === 1 && ['lecturer', 'auditorium'].includes(selectionKind(members[0])) ? `resource-card resource-${selectionKind(members[0])}` : ''} motion-safe:transition-colors motion-safe:duration-300 motion-safe:ease-out ${timing ? 'border-s-2 border-u-selection-border bg-u-selection text-u-selection-ink' : dimmed ? 'bg-u-surface text-u-muted' : 'bg-u-raised'} ${lesson.remote ? 'remote-lesson border-2 border-dashed border-u-muted' : ''}`}
                        >
                          {spotlight && (
                            <span className="sr-only">
                              Подсветка:{' '}
                              {spotlights
                                .map((member) => member.label)
                                .join(', ')}
                              .
                            </span>
                          )}
                          <div className="flex items-start justify-between gap-2">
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
                                <Popover.Content
                                  className="max-h-[min(60dvh,var(--available-height))] w-[min(340px,calc(100vw-24px))] overflow-y-auto p-3"
                                  positionerProps={{
                                    align: 'start',
                                    sideOffset: 6,
                                  }}
                                >
                                  <Popover.Title className="m-0 text-sm wrap-anywhere">
                                    {lesson.subject || 'Занятие'}
                                  </Popover.Title>
                                  {metadata}
                                </Popover.Content>
                              </Popover.Root>
                            </h4>
                            {!roomInMembers && (
                              <span className="max-w-[42%] shrink-0 pt-0.5 text-right text-xs leading-snug font-semibold wrap-anywhere">
                                <LessonRoom lesson={lesson} includeBuilding />
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            {participants}
                            {kind && (
                              <span
                                className="text-[11px] text-u-muted"
                                title={kind.title}
                              >
                                <span aria-hidden="true">{kind.label}</span>
                                <span className="sr-only">{kind.title}</span>
                              </span>
                            )}
                            {timing && (
                              <span className="text-xs font-semibold">
                                {timing}
                              </span>
                            )}
                            {!!lesson.metadataWarnings?.length && (
                              <span
                                className="text-xs text-u-warning"
                                title="Есть пояснения к данным"
                              >
                                <Icon name="info" size={12} />
                                <span className="sr-only">
                                  Есть пояснения к данным
                                </span>
                              </span>
                            )}
                          </div>
                          {entry === military && (
                            <MilitaryAgenda date={lesson.date} />
                          )}
                        </article>
                      </li>
                    );
                  })}
                </ol>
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
