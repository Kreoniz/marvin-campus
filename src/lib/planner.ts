import { addDays, monday, validDate } from './dates.ts';
import {
  compareDay,
  comparisonScope,
  lessonKey,
  lessonsFor,
  subtract,
} from './domain.ts';
import { isGroup, scheduleKey } from './schedule-ref.ts';
import type { GroupSchedule, Interval, Lesson } from './types.ts';

// Editable date presets. The upstream timetable has weekly snapshots, not a term catalogue.
export function semester(date: string) {
  const year = Number(date.slice(0, 4)),
    month = Number(date.slice(5, 7));
  if (month > 1 && month < 9)
    return { from: year + '-02-01', to: year + '-08-31' };
  const autumn = month === 1 ? year - 1 : year;
  return { from: autumn + '-09-01', to: autumn + 1 + '-01-31' };
}
export function weekRange(from: string, to: string) {
  if (
    !validDate(from) ||
    !validDate(to) ||
    from > to ||
    to > addDays(from, 216)
  )
    return [];
  const weeks: string[] = [];
  for (let week = monday(from); week <= to; week = addDays(week, 7))
    weeks.push(week);
  return weeks;
}

export function remaining(interval: Interval, minute: number, minimum: number) {
  const start = Math.max(interval.start, minute);
  return interval.end - start >= Math.max(1, minimum)
    ? { start, end: interval.end }
    : undefined;
}

export function availableWindow(
  rows: GroupSchedule[],
  day: string,
  today: string,
  minute: number,
  minimum: number,
) {
  const end = addDays(monday(day), 6);
  for (let date = day; date <= end; date = addDays(date, 1)) {
    const result = compareDay(rows, date);
    if (!result.complete) continue;
    for (const window of result.free) {
      const interval = remaining(window, date === today ? minute : 0, minimum);
      if (interval) return { date, interval };
    }
  }
}

interface Parallel extends Interval {
  left: Lesson;
  right: Lesson;
  shared: boolean;
}
interface Visit extends Interval {
  lesson: Lesson;
  before: boolean;
}

export function intersections(rows: GroupSchedule[], date: string) {
  const { included } = comparisonScope(rows, date);
  if (
    rows.length !== 2 ||
    included.length !== 2 ||
    scheduleKey(rows[0].selection) === scheduleKey(rows[1].selection)
  )
    return;
  const [left, right] = rows.map((r) =>
    lessonsFor(r).filter((l) => l.date === date),
  );
  const parallel: Parallel[] = [];
  for (const a of left)
    for (const b of right) {
      const start = Math.max(a.start, b.start),
        end = Math.min(a.end, b.end);
      if (start < end)
        parallel.push({
          start,
          end,
          left: a,
          right: b,
          shared: !!a.id && lessonKey(a) === lessonKey(b),
        });
    }
  const visits: Visit[] = [];
  const teacher = rows.findIndex((r) => r.selection.kind === 'lecturer');
  // A teacher may have just one scheduled class. Only consider its immediate
  // edges, within the group's on-campus day, without assuming teacher presence.
  if (teacher !== -1 && isGroup(rows[1 - teacher].selection)) {
    const [teaching, group] = teacher === 0 ? [left, right] : [right, left];
    const onsite = group.filter((l) => !l.remote);
    if (onsite.length) {
      const gaps = subtract(
        {
          start: Math.min(...onsite.map((l) => l.start)),
          end: Math.max(...onsite.map((l) => l.end)),
        },
        [...left, ...right],
      );
      for (const lesson of teaching) {
        if (lesson.remote || !lesson.room.trim()) continue;
        for (const gap of gaps) {
          if (gap.end === lesson.start)
            visits.push({
              start: Math.max(gap.start, gap.end - 10),
              end: gap.end,
              before: true,
              lesson,
            });
          if (gap.start === lesson.end)
            visits.push({
              start: gap.start,
              end: Math.min(gap.end, gap.start + 10),
              before: false,
              lesson,
            });
        }
      }
    }
  }
  return {
    ...compareDay(rows, date),
    parallel: parallel.sort((a, b) => a.start - b.start),
    visits: visits.sort((a, b) => a.start - b.start),
  };
}
