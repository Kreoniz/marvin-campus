import { isMilitaryPreparation } from '../../../lib/lesson-kind.ts';
import { reservedEnd } from './vertical-layout.ts';
import type { LessonBlock } from '../../../lib/lesson-layout.ts';
import { isGroup, scheduleKey } from '../../../lib/schedule-ref.ts';
import type { Selection } from '../../../lib/types.ts';
import {
  SOURCE_INSET,
  sourceLayout,
  type SourceOccurrence,
} from './source-layout.ts';

export type WeekItem = SourceOccurrence & { width: number | string } & (
    | { display: 'card' | 'upper' | 'lower'; rail?: never }
    | { display: 'rail'; rail: { right: number; slots: (Selection | null)[] } }
  );

export function supportsPersonalWeek(selections: Selection[]) {
  return (
    selections.length >= 2 &&
    selections.length <= 4 &&
    selections.every(isGroup)
  );
}

export function weekLayout(
  blocks: LessonBlock[],
  selections: Selection[],
  start: number,
  scale: number,
  ordered: boolean,
  personalKey?: string,
  compact = false,
): { width: number; occurrences: WeekItem[] } {
  const normal = sourceLayout(blocks, selections, start, scale, ordered);
  const full = {
    width: normal.width,
    occurrences: normal.occurrences.map((entry): WeekItem => ({
      ...entry,
      display: 'card',
      width: normal.cardWidth,
    })),
  };
  if (
    !ordered ||
    !supportsPersonalWeek(selections) ||
    blocks.some(
      (b) =>
        b.parallel ||
        b.lesson.end - b.lesson.start >= 240 ||
        isMilitaryPreparation(b.lesson.subject),
    )
  )
    return full;

  const mine = selections.find((s) => scheduleKey(s) === personalKey);
  if (mine) {
    const friends = selections.filter((s) => s !== mine);
    const pitch =
      compact || friends.length === 1 ? 24 : friends.length === 2 ? 16 : 14;
    // Source occurrences are chronological. Check the occupied edge of every
    // participant (including aliases) without allocating another layout per group.
    const until = new Map<string, number>();
    for (const entry of normal.occurrences) {
      const end = reservedEnd(entry, start, scale);
      for (const member of entry.block.members) {
        const key = scheduleKey(member);
        if ((until.get(key) ?? -Infinity) > entry.top) return full;
        until.set(key, end);
      }
    }
    const occurrences = normal.occurrences.map((entry): WeekItem => {
      const lessons = entry.block.memberLessons;
      if (lessons[scheduleKey(mine)]) {
        return {
          ...entry,
          member: mine,
          left: SOURCE_INSET,
          display: 'card',
          width: `calc(100% - ${SOURCE_INSET + 2 + friends.length * pitch}px)`,
        };
      }
      // A shared event is one button. Gaps leave unrelated rails clickable.
      const attending = friends.map((s) => !!lessons[scheduleKey(s)]);
      const first = attending.indexOf(true);
      const last = attending.lastIndexOf(true);
      const slots = friends
        .slice(first, last + 1)
        .map((s) => (lessons[scheduleKey(s)] ? s : null));
      return {
        ...entry,
        display: 'rail',
        width: slots.length * pitch,
        rail: { right: 2 + (friends.length - last - 1) * pitch, slots },
      };
    });
    return {
      width: compact && friends.length > 1 ? 162 + friends.length * pitch : 164,
      occurrences: occurrences.sort(
        (a, b) => a.top - b.top || Number(!!a.rail) - Number(!!b.rail),
      ),
    };
  }
  if (selections.length !== 2 || normal.columns !== 2) return full;
  // Only the time label is shared. Each row keeps its own trigger and identity.
  const byTime = new Map<string, WeekItem>();
  for (const item of full.occurrences) {
    if (item.block.members.length !== 1 || item.height < 58) continue;
    const { start, end } = item.block.lesson;
    const key = `${start}:${end}`;
    const first = byTime.get(key);
    if (!first) {
      byTime.set(key, item);
      continue;
    }
    const half = (first.height - 2) / 2;
    first.display = 'upper';
    item.display = 'lower';
    item.top += half + 2;
    for (const row of [first, item]) {
      row.height = half;
      row.left = 57;
      row.width = 'calc(100% - 66px)';
    }
  }
  return full;
}
