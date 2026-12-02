import { useState, type CSSProperties, type ReactNode } from 'react';
import { Skeleton } from 'unlikely-ui/skeleton';
import { agendaIntervals, dayAgenda } from '../../../lib/agenda.ts';
import { formatDay, timeLabel } from '../../../lib/dates.ts';
import { lessonGroupLabel } from '../../../lib/subgroups.ts';
import { lessonColor, type GroupColors } from '../../../lib/colors.ts';
import type {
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
import MilitaryPreview from '../../resources/MilitaryPreview.tsx';
import DayEmpty from './DayEmpty.tsx';
import { isMilitaryPreparation } from '../../../lib/lesson-kind.ts';

function MilitaryAgenda({
  date,
  subject,
  participants,
  children,
}: {
  date: string;
  subject: string;
  participants: ReactNode;
  children: ReactNode;
}) {
  const [visited, setVisited] = useState(false);
  return (
    <details
      className="agenda-military group"
      onToggle={(event) => {
        if (event.currentTarget.open) setVisited(true);
      }}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-u-ink [&::-webkit-details-marker]:hidden">
        <span className="shrink-0 text-sm font-bold">ВУЦ</span>
        <span className="sr-only"> — {subject}</span>
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
          {participants}
        </span>
        <span className="shrink-0 motion-safe:transition-transform motion-safe:duration-150 group-open:rotate-90">
          <Icon name="right" size={16} />
        </span>
      </summary>
      <div className="pb-2">
        {children}
        {visited && <MilitaryPreview date={date} />}
      </div>
    </details>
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
}: Props) {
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
          {agendaIntervals(entries).map((interval) => (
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
                  const members = entry.members.filter(
                    (member) => !hiddenKinds.includes(selectionKind(member)),
                  );
                  const spotlights = members.filter((member) =>
                    spotlightIds.includes(scheduleKey(member)),
                  );
                  const spotlight = spotlights.length > 0;
                  const dimmed = spotlightIds.length > 0 && !spotlight;
                  const roomInMembers =
                    !lesson.remote &&
                    members.some(
                      (member) =>
                        member.kind === 'auditorium' &&
                        member.label.trim() === lesson.room.trim(),
                    );
                  const military =
                    entry.members.some(isGroup) &&
                    isMilitaryPreparation(lesson.subject);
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
                        {!roomInMembers && (
                          <>
                            <LessonRoom lesson={lesson} /> ·{' '}
                          </>
                        )}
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
                        className={`relative min-w-0 ${military ? 'px-1' : 'px-1 py-2'} ${members.length === 1 && ['lecturer', 'auditorium'].includes(selectionKind(members[0])) ? `resource-card resource-${selectionKind(members[0])}` : ''} motion-safe:transition-colors motion-safe:duration-300 motion-safe:ease-out ${dimmed ? 'bg-u-surface text-u-muted' : 'bg-u-raised'} ${lesson.remote ? 'remote-lesson border-2 border-dashed border-u-muted' : ''}`}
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
                        {military ? (
                          <MilitaryAgenda
                            date={lesson.date}
                            subject={lesson.subject}
                            participants={participants}
                          >
                            {metadata}
                          </MilitaryAgenda>
                        ) : (
                          <>
                            <h4 className="m-0 text-sm leading-snug font-bold wrap-anywhere">
                              {lesson.subject || 'Занятие'}
                            </h4>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {participants}
                            </div>
                            {metadata}
                          </>
                        )}
                      </article>
                    </li>
                  );
                })}
              </ol>
            </li>
          ))}
        </ol>
      ) : (
        <p className="my-5 text-sm text-u-muted" role="status">
          <DayEmpty schedules={schedules} day={day} hiddenKinds={hiddenKinds} />
        </p>
      )}
    </section>
  );
}
