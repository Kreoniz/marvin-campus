import { Popover } from 'unlikely-ui/popover';
import type { AgendaEntry } from '../../../lib/agenda.ts';
import { timeLabel } from '../../../lib/dates.ts';
import {
  LessonRoom,
  LessonTeachers,
  LessonTeacherSources,
} from '../../resources/LessonResources.tsx';
import LessonDocument from '../../resources/LessonDocument.tsx';
import Icon from '../../../shared/ui/Icon.tsx';

export default function LessonPreview({
  entry,
  groups,
  parallel,
}: {
  entry: AgendaEntry;
  groups?: string;
  parallel?: AgendaEntry['lesson'][];
}) {
  const { lesson } = entry;
  const audience = lesson.audiences?.join('; ') || lesson.audience;
  return (
    <Popover.Content
      className="lesson-preview max-h-[min(60dvh,var(--available-height))] w-[min(320px,calc(100vw-24px))] overflow-y-auto p-3"
      positionerProps={{ align: groups ? 'center' : 'start', sideOffset: 6 }}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          {groups && (
            <p className="m-0 mb-1 text-xs text-u-muted">
              {groups}
              {entry.staleMembers.length > 0 && ' · Сохранённые данные'}
            </p>
          )}
          <Popover.Title className="m-0 text-sm wrap-anywhere">
            {lesson.subject || 'Занятие'}
          </Popover.Title>
        </div>
        <Popover.Close
          aria-label="Закрыть подробности"
          className="-mt-1 -mr-1 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded border-0 bg-transparent text-u-ink hover:bg-u-well"
        >
          <Icon name="close" size={16} />
        </Popover.Close>
      </div>
      <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2 text-sm font-bold tabular-nums">
        <span>
          {timeLabel(lesson.start)}–{timeLabel(lesson.end)}
        </span>
        <LessonRoom lesson={lesson} includeBuilding />
      </div>

      {audience && audience !== groups && (
        <p className="mt-1 mb-0 text-xs leading-snug wrap-anywhere">
          {audience}
        </p>
      )}
      {lesson.metadataWarnings?.map((warning) => (
        <p className="mt-1 mb-0 text-xs text-u-muted" key={warning}>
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
      {parallel?.slice(1).map((other, index) => (
        <div key={index} className="mt-2 border-t border-u-line pt-2 text-xs">
          <strong>{other.subject}</strong> ·{' '}
          <LessonRoom lesson={other} includeBuilding />
          <p>
            {other.kind} <LessonTeachers lesson={other} />
          </p>
          <LessonDocument lesson={other} />
        </div>
      ))}
    </Popover.Content>
  );
}
