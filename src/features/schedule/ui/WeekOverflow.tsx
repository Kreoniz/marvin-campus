import { useRef, useState, type CSSProperties } from 'react';
import { Popover } from 'unlikely-ui/popover';
import { chipColor, type GroupColors } from '../../../lib/colors.ts';
import { formatDay, timeLabel } from '../../../lib/dates.ts';
import { scheduleKey } from '../../../lib/schedule-ref.ts';
import { selectionLabel } from '../../../lib/subgroups.ts';
import Icon from '../../../shared/ui/Icon.tsx';
import Sheet from '../../../shared/ui/Sheet.tsx';
import { weekLessonCount, type WeekEvent } from '../model/week-board.ts';

interface Props {
  date: string;
  events: WeekEvent[];
  colors: GroupColors;
  style: CSSProperties & { width?: number };
  schedules?: number;
  openDay: (date: string, key?: string) => void;
}

function range(start: number, end: number) {
  return timeLabel(start) + '–' + timeLabel(end);
}

function TimeEntries({
  events,
  colors,
  singleTime,
}: Pick<Props, 'events' | 'colors'> & { singleTime: boolean }) {
  return (
    <ul className="time-entries">
      {events.map(({ block, members }) => (
        <li key={block.identity} className="time-entry">
          <div className="time-members">
            {members.map((m) => (
              <span key={scheduleKey(m)}>
                <i
                  style={{ background: chipColor(colors[scheduleKey(m)] ?? 0) }}
                />
                {selectionLabel(m)}
              </span>
            ))}
            {!!block.staleMembers.length && <small>Сохранённые данные</small>}
          </div>
          {(block.parallel ?? [block.lesson]).map((l, i) => {
            const teacher =
              l.teacher || l.teachers?.map((t) => t.label).join(', ');
            return (
              <div key={i}>
                {!singleTime && <time>{range(l.start, l.end)}</time>}
                <div className="time-subject">
                  <strong>{l.subject || 'Занятие'}</strong>
                  <b>
                    {l.remote ? 'Онлайн' : l.room || 'Аудитория не указана'}
                  </b>
                </div>
                <span>
                  {[
                    l.kind,
                    teacher &&
                      !members.some((m) => m.label === teacher) &&
                      teacher,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
            );
          })}
        </li>
      ))}
    </ul>
  );
}

export default function WeekOverflow({
  date,
  events,
  colors,
  style,
  schedules,
  openDay,
}: Props) {
  const [mode, setMode] = useState<'preview' | 'pinned' | null>(null);
  const dismissed = useRef(false);
  const first = events[0].block.lesson;
  const singleTime = events.every(
    ({ block }) =>
      block.lesson.start === first.start && block.lesson.end === first.end,
  );
  const title =
    formatDay(date, { weekday: 'short', day: 'numeric', month: 'long' }) +
    (singleTime ? ' · ' + range(first.start, first.end) : '');
  const details = (
    <>
      <TimeEntries events={events} colors={colors} singleTime={singleTime} />
      <button
        type="button"
        className="time-action"
        onClick={() => {
          setMode(null);
          openDay(date, scheduleKey(events[0].members[0]));
        }}
      >
        Открыть день <Icon name="right" size={16} />
      </button>
    </>
  );

  if (schedules !== undefined)
    return (
      <>
        <button
          type="button"
          className="seven-count"
          aria-label={
            title +
            (singleTime ? '' : ' · ' + timeLabel(first.start)) +
            ' · Ещё расписаний: ' +
            schedules
          }
          aria-haspopup="dialog"
          aria-expanded={!!mode}
          style={style}
          onClick={() => setMode('pinned')}
        >
          <b>+{schedules}</b>
        </button>
        <Sheet
          title={title}
          className="time-sheet"
          open={!!mode}
          onClose={() => setMode(null)}
        >
          {details}
        </Sheet>
      </>
    );

  const width = style.width ?? 0;
  const total = weekLessonCount(events);
  return (
    <Popover.Root
      open={!!mode}
      onOpenChange={(next, change) => {
        if (change.reason === 'trigger-hover') {
          if (mode === 'pinned') return change.cancel();
          setMode(next ? 'preview' : null);
        } else if (change.reason === 'trigger-press') {
          setMode(mode === 'pinned' ? null : 'pinned');
        } else if (!next) {
          // Escape and Close restore focus to the trigger. Preview again only
          // when the user has left it and moves back.
          dismissed.current =
            change.reason === 'escape-key' || change.reason === 'close-press';
          setMode(null);
        }
      }}
    >
      <Popover.Trigger
        openOnHover
        delay={100}
        closeDelay={120}
        className="seven-more"
        style={style}
        aria-label={`Показать занятия. ${title}. Ещё занятий: ${total}`}
        onBlur={() => {
          dismissed.current = false;
        }}
        onFocus={(e) => {
          if (
            !mode &&
            !dismissed.current &&
            e.currentTarget.matches(':focus-visible')
          )
            setMode('preview');
        }}
      >
        {width >= 65 && (
          <span>
            {events.slice(0, width >= 115 ? 6 : 3).map((e) => (
              <i
                key={e.block.identity}
                style={{
                  background: chipColor(colors[scheduleKey(e.members[0])] ?? 0),
                }}
              />
            ))}
          </span>
        )}
        +{total}
        {width >= 105 && <Icon name="right" size={13} />}
      </Popover.Trigger>
      <Popover.Content
        className="time-popover w-[min(344px,calc(100vw-32px))] max-h-[min(65dvh,var(--available-height))] overflow-y-auto overscroll-contain p-0"
        positionerProps={{ side: 'right', sideOffset: 7 }}
        initialFocus={mode === 'preview' ? false : undefined}
      >
        <div className="time-heading">
          <Popover.Title className="m-0 text-sm">{title}</Popover.Title>
          <Popover.Close aria-label="Закрыть подробности">
            <Icon name="close" size={17} />
          </Popover.Close>
        </div>
        {details}
      </Popover.Content>
    </Popover.Root>
  );
}
