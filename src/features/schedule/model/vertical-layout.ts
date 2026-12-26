import type { LessonBlock } from '../../../lib/lesson-layout.ts';
import { scheduleKey } from '../../../lib/schedule-ref.ts';
import type { Selection } from '../../../lib/types.ts';
import { eventOwner } from './event-owner.ts';

export interface VerticalPlacement {
  block: LessonBlock;
  top: number;
  height: number;
  column: number;
  columns: number;
}

export function reservedEnd(
  { block, top, height }: Pick<VerticalPlacement, 'block' | 'top' | 'height'>,
  origin: number,
  scale: number,
) {
  return Math.max((block.lesson.end - origin) * scale, top + height);
}

// Presentation geometry only: painted minimum heights must not change the
// lesson times used by presence/free calculations or the horizontal timeline.
export function verticalLayout(
  blocks: LessonBlock[],
  origin: number,
  scale: number,
  selections?: Selection[],
): VerticalPlacement[] {
  const priority = new Map(
    selections?.map((s, index) => [scheduleKey(s), index]),
  );
  const ownerKey = (block: LessonBlock) => {
    const owner = selections
      ? selections.find((s) =>
          block.members.some((m) => scheduleKey(m) === scheduleKey(s)),
        )
      : eventOwner(block.members);
    return owner ? scheduleKey(owner) : '';
  };
  const ordered = blocks.map((block) => {
    const top = (block.lesson.start - origin) * scale;
    const height = Math.max(
      (block.lesson.end - block.lesson.start) * scale - 3,
      18,
    );
    return {
      block,
      top,
      height,
      reserveEnd: reservedEnd({ block, top, height }, origin, scale),
    };
  });
  if (selections)
    ordered.sort(
      (a, b) =>
        a.top - b.top ||
        (priority.get(ownerKey(a.block)) ?? Infinity) -
          (priority.get(ownerKey(b.block)) ?? Infinity) ||
        b.reserveEnd - a.reserveEnd ||
        a.block.identity.localeCompare(b.block.identity),
    );
  const result: VerticalPlacement[] = [];
  const lastLane = new Map<string, number>();
  let cluster: typeof ordered = [];
  let until = -Infinity;
  function finish() {
    const ends: number[] = [];
    const placed = cluster.map((entry) => {
      const key = ownerKey(entry.block);
      const preferred = lastLane.get(key);
      const occupiedEdge = ends.reduce(
        (edge, end, index) => (end > entry.top ? index : edge),
        -1,
      );
      // Keep affinity inside the occupied span only. An old right-hand lane
      // must not leave a hole after its left-hand neighbor has finished.
      let column =
        preferred !== undefined &&
        preferred <= occupiedEdge &&
        ends[preferred] <= entry.top
          ? preferred
          : ends.findIndex((end) => end <= entry.top);
      if (column < 0) column = ends.length;
      ends[column] = entry.reserveEnd;
      lastLane.set(key, column);
      return { ...entry, column };
    });
    for (const entry of placed) {
      result.push({
        block: entry.block,
        top: entry.top,
        height: entry.height,
        column: entry.column,
        columns: ends.length,
      });
    }
    cluster = [];
  }
  for (const entry of ordered) {
    if (entry.top >= until) {
      finish();
      until = -Infinity;
    }
    cluster.push(entry);
    until = Math.max(until, entry.reserveEnd);
  }
  finish();
  return result;
}

// A start label sits 6px below its tick, while the clock is centred. Reserve
// space for the clock first, then for lessons on the date being read.
export function axisLabels(
  starts: number[][],
  selected: number,
  scale: number,
  minute?: number,
) {
  const local = new Set(starts[selected]);
  const counts = new Map<number, number>();
  for (const day of starts)
    for (const time of day) counts.set(time, (counts.get(time) ?? 0) + 1);
  const candidates = [...counts].filter(
    ([time, count]) => local.has(time) || count > 1,
  );
  candidates.sort(
    ([a, ca], [b, cb]) =>
      Number(local.has(b)) - Number(local.has(a)) || cb - ca || a - b,
  );
  const labels: number[] = [];
  for (const [time] of candidates) {
    if (minute !== undefined && Math.abs((time - minute) * scale + 6) < 16)
      continue;
    if (labels.every((other) => Math.abs(time - other) * scale >= 16))
      labels.push(time);
  }
  return labels.sort((a, b) => a - b);
}
