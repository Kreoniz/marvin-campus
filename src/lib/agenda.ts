import { eventMemberLessons, lessonBlocks } from './lesson-layout.ts';
import type { LessonBlock } from './lesson-layout.ts';
import type { GroupSchedule } from './types.ts';
import { scheduleKey } from './schedule-ref.ts';

export type AgendaEntry = Pick<
  LessonBlock,
  'identity' | 'lesson' | 'members' | 'memberLessons' | 'staleMembers'
>;

export function dayAgenda(
  schedules: GroupSchedule[],
  date: string,
): AgendaEntry[] {
  return lessonBlocks(schedules, date).flatMap((block) =>
    (block.parallel ?? [block.lesson]).map((lesson, index) => ({
      identity: `${block.identity}:${index}`,
      lesson,
      members: block.members,
      memberLessons: Object.fromEntries(
        block.members.map((member) => [
          scheduleKey(member),
          eventMemberLessons(block, scheduleKey(member), lesson),
        ]),
      ),
      staleMembers: block.staleMembers,
    })),
  );
}

interface AgendaInterval {
  start: number;
  end: number;
  entries: AgendaEntry[];
  others: AgendaEntry[];
}

// Equal bounds share a time heading. A friend overlapping exactly one personal
// interval can be disclosed there, always with its own start and end.
export function agendaIntervals(
  entries: AgendaEntry[],
  personalKey?: string,
  foldFriends = false,
): AgendaInterval[] {
  const intervals = new Map<string, AgendaInterval>();
  function add(entry: AgendaEntry) {
    const { start, end } = entry.lesson;
    const key = `${start}:${end}`;
    const interval = intervals.get(key);
    if (interval) interval.entries.push(entry);
    else intervals.set(key, { start, end, entries: [entry], others: [] });
  }
  const own = (entry: AgendaEntry) =>
    !!personalKey && !!entry.memberLessons[personalKey];
  const friends: AgendaEntry[] = [];
  for (const entry of entries) {
    if (personalKey && !own(entry)) friends.push(entry);
    else add(entry);
  }
  // Insert personal entries first within an exact interval. For simultaneous
  // starts with unequal ends, move the whole personal interval first.
  const mine = foldFriends ? [...intervals.values()] : [];
  for (const entry of friends) {
    if (foldFriends) {
      const { start, end } = entry.lesson;
      const matching = mine.filter(
        (slot) => slot.start < end && start < slot.end,
      );
      if (matching.length === 1) {
        matching[0].others.push(entry);
        continue;
      }
    }
    add(entry);
  }
  return [...intervals.values()].sort(
    (a, b) =>
      a.start - b.start ||
      Number(own(b.entries[0])) - Number(own(a.entries[0])) ||
      a.end - b.end,
  );
}

// Fold against exact intervals first. Only the displayed heading may be shared
// by simultaneous lessons with different endings.
export function agendaStarts(intervals: AgendaInterval[]) {
  const starts: (Omit<AgendaInterval, 'end'> & { end?: number })[] = [];
  for (const interval of intervals) {
    const group = starts.at(-1);
    if (!group || group.start !== interval.start) {
      starts.push({
        ...interval,
        entries: [...interval.entries],
        others: [...interval.others],
      });
    } else {
      group.end = undefined;
      group.entries.push(...interval.entries);
      group.others.push(...interval.others);
    }
  }
  return starts;
}
