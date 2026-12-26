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
  sourceCardWidth,
  sourceLayout,
  type SourceOccurrence,
} from './source-layout.ts';

export type WeekItem = SourceOccurrence & { width: number } & (
    | { display: 'card'; rail?: never }
    | { display: 'rail'; rail: { right: number; slots: (Selection | null)[] } }
  );

type Lane = { member: Selection; left: number; width: number };
type Layout = { width: number; occurrences: WeekItem[]; lanes: Lane[] };

const phoneGap = 4;
const minimumCard = 80;
export const fourLaneWidth = 2 * SOURCE_INSET + 4 * minimumCard + 3 * phoneGap;

// Keep the same pitch beyond the viewport so more sources scroll into view.
function phoneBands(count: number, available: number, limit: 3 | 4) {
  const across = Math.min(count, available >= fourLaneWidth ? limit : 3);
  const pitch = Math.max(
    (available - 2 * SOURCE_INSET + phoneGap) / across,
    minimumCard + phoneGap,
  );
  return {
    pitch,
    width: 2 * SOURCE_INSET + count * pitch - phoneGap,
  };
}

export function weekLayout(
  blocks: LessonBlock[],
  selections: Selection[],
  start: number,
  scale: number,
  ordered: boolean,
  personalKey?: string,
  phoneWidth?: number,
  companionKey?: string,
  foldedKeys: readonly string[] = [],
  phoneColumns: 3 | 4 = 3,
): Layout {
  if (ordered && foldedKeys.length) {
    const folded = new Set(foldedKeys);
    const open = selections.filter((s) => !folded.has(scheduleKey(s)));
    if (open.length && open.length < selections.length)
      return foldedWeek(
        blocks,
        open,
        selections.filter((s) => folded.has(scheduleKey(s))),
        start,
        scale,
        phoneWidth,
      );
  }
  const normal = sourceLayout(blocks, selections, start, scale, ordered);
  const bands =
    ordered && phoneWidth !== undefined && normal.columns >= 3
      ? phoneBands(normal.columns, phoneWidth, phoneColumns)
      : undefined;
  const occurrences = normal.occurrences.map((entry): WeekItem => ({
    ...entry,
    display: 'card',
    left: bands ? SOURCE_INSET + entry.column * bands.pitch : entry.left,
    width: bands ? bands.pitch - phoneGap : normal.cardWidth,
  }));
  const lanes = new Map<number, Lane>();
  if (ordered && selections.length > 1) {
    for (const { member, left, width } of occurrences)
      lanes.set(left, { member, left, width });
  }
  const full: Layout = {
    lanes: [...lanes.values()].sort((a, b) => a.left - b.left),
    width: bands?.width ?? normal.width,
    occurrences,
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
    const companion = selections.find(
      (s) => s !== mine && scheduleKey(s) === companionKey,
    );
    const friends = selections.filter((s) => s !== mine && s !== companion);
    const pitch = 24;
    const inset = SOURCE_INSET + 2 + friends.length * pitch;
    const gap = 4;
    const width = Math.max(
      phoneWidth ?? 0,
      inset +
        (companion ? (phoneWidth === undefined ? 156 : 118) * 2 + gap : 144),
    );
    const cardWidth = (width - inset - gap) / 2;
    const occurrences = normal.occurrences.map((entry): WeekItem => {
      const lessons = entry.block.memberLessons;
      const own = !!lessons[scheduleKey(mine)];
      const other =
        companion && lessons[scheduleKey(companion)] ? companion : undefined;
      if (own || other) {
        return {
          ...entry,
          member: own ? mine : (other ?? mine),
          left: SOURCE_INSET + (own ? 0 : cardWidth + gap),
          display: 'card',
          width: !companion || (own && other) ? width - inset : cardWidth,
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
      width,
      lanes: [
        {
          member: mine,
          left: SOURCE_INSET,
          width: companion ? cardWidth : width - inset,
        },
        ...(companion
          ? [
              {
                member: companion,
                left: SOURCE_INSET + cardWidth + gap,
                width: cardWidth,
              },
            ]
          : []),
        ...friends.map((member, index) => ({
          member,
          left: width - 2 - (friends.length - index) * pitch,
          width: pitch,
        })),
      ],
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
    const { width, pitch } = phoneBands(count, phoneWidth, phoneColumns);
    full.lanes = selections.map((member, index) => ({
      member,
      left: SOURCE_INSET + index * pitch,
      width: pitch - phoneGap,
    }));
    for (const item of full.occurrences) {
      const first = selections.indexOf(item.member);
      let end = first + 1;
      while (
        end < count &&
        item.block.memberLessons[scheduleKey(selections[end])]
      )
        end++;
      item.left = SOURCE_INSET + first * pitch;
      item.width = (end - first) * pitch - phoneGap;
    }
    return { ...full, width };
  }
  return full;
}

// Give expanded schedules first claim to shared cards. Keep the allocator's
// extra columns for collisions, even when the owner is only a narrow rail.
function foldedWeek(
  blocks: LessonBlock[],
  open: Selection[],
  folded: Selection[],
  start: number,
  scale: number,
  phoneWidth?: number,
): Layout {
  const order = [...open, ...folded];
  const { occurrences } = sourceLayout(blocks, order, start, scale);
  const columns = new Map<Selection, Set<number>>();
  for (const { member, column } of occurrences) {
    const owned = columns.get(member) ?? new Set<number>();
    owned.add(column);
    columns.set(member, owned);
  }
  // Preserve phone positions while loading. On desktop skip empty bands.
  function slotsFor(members: Selection[]) {
    return members.flatMap((member) => {
      const owned = columns.get(member);
      const ids = owned
        ? [...owned].sort((a, b) => a - b)
        : phoneWidth === undefined
          ? []
          : [-1];
      return ids.map((column) => ({ column, member }));
    });
  }
  const cards = slotsFor(open);
  const rails = slotsFor(folded);
  if (!cards.length && !rails.length)
    return {
      width: sourceCardWidth(1) + 2 * SOURCE_INSET,
      lanes: [],
      occurrences: [],
    };
  if (!cards.length) cards.push({ column: -1, member: open[0] });
  const slots = [...cards, ...rails];
  const count = cards.length;
  const pitch = 24;
  const gap = 4;
  const inset =
    SOURCE_INSET + 2 + (slots.length - count) * pitch + gap * (count - 1);
  const width = Math.max(
    phoneWidth ?? 0,
    inset + count * (phoneWidth === undefined ? 144 : 120),
  );
  const cardWidth = (width - inset) / count;
  const byColumn = new Map<number, Lane>();
  const lanes = slots.map(({ member, column }, i) => {
    const lane =
      i < count
        ? {
            member,
            left: SOURCE_INSET + i * (cardWidth + gap),
            width: cardWidth,
          }
        : {
            member,
            left: width - 2 - (slots.length - i) * pitch,
            width: pitch,
          };
    if (column >= 0) byColumn.set(column, lane);
    return lane;
  });
  return {
    width,
    lanes,
    occurrences: occurrences.map((entry): WeekItem => {
      const lane = byColumn.get(entry.column)!;
      return lane.width === pitch
        ? {
            ...entry,
            ...lane,
            display: 'rail',
            rail: { right: width - lane.left - pitch, slots: [entry.member] },
          }
        : { ...entry, ...lane, display: 'card' };
    }),
  };
}
