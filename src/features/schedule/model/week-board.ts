import type { LessonBlock } from '../../../lib/lesson-layout.ts';
import { scheduleKey } from '../../../lib/schedule-ref.ts';
import type { Selection } from '../../../lib/types.ts';
import { verticalLayout } from './vertical-layout.ts';

export interface ColumnChoice {
  folded: string[];
  // An unset pin follows the personal group. Null is an explicit unpin.
  pin?: string | null;
}

// Only move the schedules the user could see in this strip or filter.
// A pinned schedule stays in its saved slot until the drop crosses the pin.
export function reorderColumns(
  groups: Selection[],
  order: string[],
  from: number,
  to: number,
  pin?: string,
) {
  if (from === to || !order[from] || !order[to]) return;
  const byKey = new Map(groups.map((group) => [scheduleKey(group), group]));
  if (
    new Set(order).size !== order.length ||
    order.some((key) => !byKey.has(key))
  )
    return;
  const moved = [...order];
  moved.splice(to, 0, ...moved.splice(from, 1));
  const unpin = order[0] === pin && moved[0] !== pin;
  const slots = new Set(moved.filter((key) => unpin || key !== pin));
  const replacements = [...slots].map((key) => byKey.get(key)!);
  let index = 0;
  return {
    groups: groups.map((group) =>
      slots.has(scheduleKey(group)) ? replacements[index++] : group,
    ),
    unpin,
  };
}

export function shownColumns(
  rows: Selection[],
  choice: ColumnChoice,
  personal: string,
) {
  const available = rows.filter(
    (row) => !choice.folded.includes(scheduleKey(row)),
  );
  const visible = available.length ? available : rows.slice(0, 1);
  const target = choice.pin === undefined ? personal : choice.pin;
  const pinned = visible.find((row) => scheduleKey(row) === target);
  return {
    pinned,
    visible: pinned
      ? [pinned, ...visible.filter((row) => row !== pinned)]
      : visible,
  };
}

export type ColumnChange =
  | { type: 'toggle' | 'only' | 'pin'; key: string }
  | { type: 'all' };

export function changeColumns(
  shown: ReturnType<typeof shownColumns>,
  keys: string[],
  action: ColumnChange,
): ColumnChoice {
  const pin = shown.pinned ? scheduleKey(shown.pinned) : null;
  const open = shown.visible.map(scheduleKey);
  const folded = keys.filter((key) => !open.includes(key));
  if (action.type === 'all') return { folded: [], pin };
  const key = action.key;
  if (!keys.includes(key)) return { folded, pin };
  if (action.type === 'only')
    return { folded: keys.filter((id) => id !== key), pin: key };
  if (action.type === 'pin')
    return {
      folded: folded.filter((id) => id !== key),
      pin: key === pin ? null : key,
    };
  if (folded.includes(key))
    return { folded: folded.filter((id) => id !== key), pin };
  if (open.length <= 1) return { folded, pin };
  return { folded: [...folded, key], pin: key === pin ? null : pin };
}

export interface BoardCell {
  block: LessonBlock;
  top: number;
  height: number;
  slot: number;
  members: Selection[];
  linkedTo?: Selection;
}

// Allocate per source before joining neighbours. A shared event must reserve
// space even in a column where it is represented only by a link.
export function boardLayout(
  blocks: LessonBlock[],
  rows: Selection[],
  start: number,
  scale: number,
) {
  const byEvent = new Map<LessonBlock, BoardCell[]>();
  let slots = 0;
  const lanes = rows.map((row) => {
    const key = scheduleKey(row);
    const entries = verticalLayout(
      blocks.filter((block) => block.memberLessons[key]),
      start,
      scale,
    );
    const span = Math.max(1, ...entries.map((entry) => entry.columns));
    const lane = { row, key, slot: slots, span, empty: !entries.length };
    for (const { block, column, top, height } of entries) {
      const cells = byEvent.get(block) ?? [];
      cells.push({ block, top, height, slot: slots + column, members: [row] });
      byEvent.set(block, cells);
    }
    slots += span;
    return lane;
  });
  return { lanes, slots, byEvent };
}

export function boardCells(
  layout: ReturnType<typeof boardLayout>,
  frozen: number,
) {
  const result: BoardCell[] = [];
  for (const entries of layout.byEvent.values()) {
    let last: BoardCell | undefined;
    for (const entry of entries) {
      if (
        last &&
        entry.slot !== frozen &&
        entry.slot === last.slot + last.members.length
      ) {
        last.members.push(entry.members[0]);
      } else {
        last = {
          ...entry,
          members: [...entry.members],
          linkedTo: last ? entries[0].members[0] : undefined,
        };
        result.push(last);
      }
    }
  }
  return result.sort((a, b) => a.top - b.top || a.slot - b.slot);
}

export type WeekEvent = Pick<BoardCell, 'block' | 'members'>;

export function weekLessonCount(events: WeekEvent[]) {
  return events.reduce(
    (count, { block }) => count + (block.parallel?.length ?? 1),
    0,
  );
}

// Preserve canonical events and their individual details. Equal intervals
// can share a rectangle, while partial overlaps still need separate lanes.
export function weekRanges(
  blocks: LessonBlock[],
  visible: Selection[],
  start: number,
  scale: number,
) {
  const ranges = new Map<string, WeekEvent[]>();
  const rangeKey = (block: LessonBlock) =>
    block.lesson.start + '-' + block.lesson.end;
  const keys = visible.map(scheduleKey);
  for (const block of blocks) {
    const members = visible.filter((_, i) => block.memberLessons[keys[i]]);
    if (!members.length) continue;
    const key = rangeKey(block);
    const events = ranges.get(key) ?? [];
    events.push({ block, members });
    ranges.set(key, events);
  }
  const first = [...ranges.values()].map((events) => {
    events.sort(
      (a, b) => visible.indexOf(a.members[0]) - visible.indexOf(b.members[0]),
    );
    return events[0].block;
  });
  return verticalLayout(first, start, scale, visible).map(
    ({ block, ...placement }) => ({
      ...placement,
      events: ranges.get(rangeKey(block))!,
    }),
  );
}

// Tightly spaced starts share a tap target. Count distinct schedules in it,
// while keeping a shared lesson as a single event and every actual start time.
export function overflowTimes(
  ranges: ReturnType<typeof weekRanges>,
  focus: Selection[],
  scale: number,
) {
  const tracked = new Set(focus.map(scheduleKey));
  type Events = (typeof ranges)[number]['events'];
  const times: { start: number; events: Events; keys: Set<string> }[] = [];
  for (const event of ranges
    .flatMap((r) => r.events)
    .sort((a, b) => a.block.lesson.start - b.block.lesson.start)) {
    const members = event.members.filter((m) => !tracked.has(scheduleKey(m)));
    if (!members.length) continue;
    const start = event.block.lesson.start;
    let slot = times.at(-1);
    if (!slot || (start - slot.start) * scale >= 40) {
      slot = { start, events: [], keys: new Set() };
      times.push(slot);
    }
    for (const member of members) slot.keys.add(scheduleKey(member));
    slot.events.push({ ...event, members });
  }
  return times.map(({ start, events, keys }) => ({
    start,
    events,
    count: keys.size,
  }));
}
