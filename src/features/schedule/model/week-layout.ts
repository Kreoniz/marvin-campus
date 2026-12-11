import { isMilitaryPreparation } from '../../../lib/lesson-kind.ts';
import { reservedEnd } from './vertical-layout.ts';
import type { LessonBlock } from '../../../lib/lesson-layout.ts';
import {
  supportsPersonalView,
  scheduleKey,
} from '../../../lib/schedule-ref.ts';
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

export function weekLayout(
  blocks: LessonBlock[],
  selections: Selection[],
  start: number,
  scale: number,
  ordered: boolean,
  personalKey?: string,
  phoneWidth?: number,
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
    phoneWidth !== undefined &&
    selections.length === 1 &&
    normal.columns === 1
  ) {
    // Two dates share the phone when only one timetable is selected.
    const width = Math.max(144, phoneWidth);
    for (const item of full.occurrences) item.width = width - 2 * SOURCE_INSET;
    return { ...full, width };
  }
  if (
    !ordered ||
    !supportsPersonalView(selections) ||
    blocks.some(
      (b) =>
        b.parallel ||
        b.lesson.end - b.lesson.start >= 240 ||
        isMilitaryPreparation(b.lesson.subject),
    )
  )
    return full;

  const mine = selections.find((s) => scheduleKey(s) === personalKey);
  if (mine || phoneWidth !== undefined) {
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
  }
  if (mine) {
    const friends = selections.filter((s) => s !== mine);
    const pitch =
      phoneWidth !== undefined || friends.length === 1
        ? 24
        : friends.length === 2
          ? 16
          : 14;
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
      width:
        phoneWidth !== undefined && friends.length > 1
          ? 162 + friends.length * pitch
          : 164,
      occurrences: occurrences.sort(
        (a, b) => a.top - b.top || Number(!!a.rail) - Number(!!b.rail),
      ),
    };
  }
  if (phoneWidth !== undefined) {
    // Fixed source positions keep a late group from moving its neighbours.
    // The conflict check above includes every member, so a shared card may
    // span adjacent participants without covering another lesson.
    const count = selections.length;
    const gap = 4;
    const width = Math.max(
      phoneWidth,
      2 * SOURCE_INSET + 72 * count + gap * (count - 1),
    );
    const pitch = (width - 2 * SOURCE_INSET + gap) / count;
    for (const item of full.occurrences) {
      const first = selections.indexOf(item.member);
      let end = first + 1;
      while (
        end < count &&
        item.block.memberLessons[scheduleKey(selections[end])]
      )
        end++;
      item.left = SOURCE_INSET + first * pitch;
      item.width = (end - first) * pitch - gap;
    }
    return { ...full, width };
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
