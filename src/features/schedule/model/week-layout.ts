import { isMilitaryPreparation } from '../../../lib/lesson-kind.ts';
import type { LessonBlock } from '../../../lib/lesson-layout.ts';
import { isGroup, scheduleKey } from '../../../lib/schedule-ref.ts';
import type { Selection } from '../../../lib/types.ts';
import { sourceLayout, type SourceOccurrence } from './source-layout.ts';

export interface WeekItem extends SourceOccurrence {
  display: 'card' | 'rail' | 'upper' | 'lower';
  width: number | string;
}

export function weekLayout(
  blocks: LessonBlock[],
  selections: Selection[],
  start: number,
  scale: number,
  ordered: boolean,
  personalKey?: string,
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
    selections.length !== 2 ||
    !selections.every(isGroup) ||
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
    // Shared events are owned by the personal column, never duplicated on the rail.
    const own = sourceLayout(blocks, [mine], start, scale);
    const friend = selections.find((s) => s !== mine)!;
    const other = sourceLayout(
      blocks.filter((b) => b.members.length === 1),
      [friend],
      start,
      scale,
    );
    if (own.columns !== 1 || other.columns !== 1) return full;
    const cards = own.occurrences.map((entry): WeekItem => ({
      ...entry,
      display: 'card',
      width: 'calc(100% - 35px)',
    }));
    const rails = other.occurrences.map((entry): WeekItem => ({
      ...entry,
      display: 'rail',
      width: 24,
    }));
    return {
      width: 164,
      occurrences: [...cards, ...rails].sort((a, b) => a.top - b.top),
    };
  }
  if (normal.columns !== 2) return full;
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
