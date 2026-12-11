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
): AgendaInterval[] {
  const intervals = new Map<string, AgendaInterval>();
  function add(entry: AgendaEntry) {
    const { start, end } = entry.lesson;
    const key = `${start}:${end}`;
    const interval = intervals.get(key);
    if (interval) interval.entries.push(entry);
    else intervals.set(key, { start, end, entries: [entry], others: [] });
  }
  const friends: AgendaEntry[] = [];
  for (const entry of entries) {
    if (personalKey && !entry.memberLessons[personalKey]) friends.push(entry);
    else add(entry);
  }
  if (friends.length) {
    const mine = [...intervals.values()];
    for (const entry of friends) {
      const { start, end } = entry.lesson;
      const matching = mine.filter(
        (slot) => slot.start < end && start < slot.end,
      );
      if (matching.length === 1) matching[0].others.push(entry);
      else add(entry);
    }
  }
  return [...intervals.values()].sort(
    (a, b) => a.start - b.start || a.end - b.end,
  );
}
