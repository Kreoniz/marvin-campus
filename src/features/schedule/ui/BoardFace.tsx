import { Fragment } from 'react';
import type { BoardCell } from '../model/week-board.ts';
import { chipColor, type GroupColors } from '../../../lib/colors.ts';
import { timeLabel } from '../../../lib/dates.ts';
import { lessonKind } from '../../../lib/lesson-kind.ts';
import { scheduleKey, isGroup } from '../../../lib/schedule-ref.ts';
import { selectionLabel } from '../../../lib/subgroups.ts';
import Icon from '../../../shared/ui/Icon.tsx';

export default function BoardFace({
  cell,
  colors,
  axisStart,
  width,
}: {
  cell: BoardCell;
  colors: GroupColors;
  axisStart: boolean;
  width: number;
}) {
  const { members, linkedTo, block } = cell;
  const { lesson, parallel } = block;
  const owner = members[0],
    saved = block.staleMembers.length > 0;
  const remote = lesson.remote;
  const room = remote ? 'Онлайн' : lesson.room;
  const color = (member: typeof owner) =>
    chipColor(colors[scheduleKey(member)] ?? 0);
  const shared = members.length > 1;
  const others = block.members.filter((m) => !members.includes(m));
  const audience = lesson.audiences?.[0] ?? lesson.audience;
  const kind = lessonKind(lesson.kind)?.label;
  const title = linkedTo
    ? selectionLabel(linkedTo)
    : parallel
      ? `${parallel.length} занятия`
      : lesson.subject || 'Занятие';
  const showTime = !axisStart || lesson.end - lesson.start !== 90;
  const sub = showTime
    ? timeLabel(lesson.start)
    : !isGroup(owner) && audience && width >= 110
      ? audience
      : others.length && width >= 146
        ? '+ ' + selectionLabel(others[0])
        : kind;
  return (
    <>
      <span className="board-subject">
        {width < 145 && /^безопасность жизнедеятельности$/iu.test(title)
          ? 'БЖД'
          : title.split(/\s+/).map((word, i) => (
              <Fragment key={i}>
                {i > 0 && ' '}
                <span>{word}</span>
              </Fragment>
            ))}
      </span>
      <span className="board-meta">
        {saved && <Icon name="clock" size={12} />}
        {linkedTo ? (
          <span className="board-link">
            <Icon name="link" size={14} />
            {width > 124 && 'Общая'}
          </span>
        ) : shared ? (
          <span className="board-peers">
            {members.slice(0, 4).map((row) => (
              <span key={scheduleKey(row)}>
                <i style={{ background: color(row) }} />
                {width > members.length * 75 + 55 && selectionLabel(row)}
              </span>
            ))}
            {width > 150 && width <= members.length * 75 + 55 && 'Общая пара'}
          </span>
        ) : (
          <span className={showTime ? 'board-start' : ''}>{sub}</span>
        )}
        {!parallel && room && <strong className="card-room">{room}</strong>}
        {parallel && <Icon name="right" size={14} />}
      </span>
    </>
  );
}
