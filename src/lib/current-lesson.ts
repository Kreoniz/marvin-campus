import { comparisonIssue, lessonsFor } from './domain.ts';
import { usableSnapshot } from './cache-policy.ts';
import { isGroup, scheduleKey, selectionKind } from './schedule-ref.ts';
import { monday, omskToday } from './dates.ts';
import type { GroupSchedule, Lesson, ScheduleKind } from './types.ts';

export function personalLessons(
  schedules: GroupSchedule[],
  personalGroup: string | undefined,
  hiddenKinds: ScheduleKind[],
  day: string,
  now: Date,
) {
  const personal = personalGroup
    ? schedules.find((row) => scheduleKey(row.selection) === personalGroup)
    : schedules.length === 1
      ? schedules[0]
      : undefined;
  if (!personal || hiddenKinds.includes(selectionKind(personal.selection)))
    return;
  const timing = currentOrNextLessons([personal], day, now);
  if (!timing) return;
  const current = timing.state === 'lesson' ? timing.lessons : [];
  const next = timing.nextLessons;
  const key = scheduleKey(personal.selection);
  return {
    minute: timing.minute,
    next: next[0],
    move:
      !timing.saved && isGroup(personal.selection) && next.length === 1
        ? roomChange(timing.previous, next[0])
        : undefined,
    label(memberLessons: Record<string, Lesson[]>) {
      const own = memberLessons[key] ?? [];
      if (own.some((lesson) => next.includes(lesson))) return 'Далее';
      if (own.some((lesson) => current.includes(lesson))) return 'Сейчас';
    },
  };
}

function roomChange(previous: Lesson[], next: Lesson) {
  if (previous.length !== 1) return;
  const from = previous[0];
  if (from.remote || next.remote || from.end > next.start) return;
  const origin = from.room.trim();
  const destination = next.room.trim();
  if (!origin || !destination) return;
  // A local room number can occur in more than one building.
  if (origin === destination) {
    if (
      from.building.trim() !== next.building.trim() ||
      (from.roomRef && next.roomRef && from.roomRef.id !== next.roomRef.id)
    )
      return;
    return 'Та же аудитория';
  }
  return `${origin} → ${destination}`;
}

export function currentOrNextLessons(
  schedules: GroupSchedule[],
  selectedDate: string,
  now: Date,
):
  | {
      state: 'lesson' | 'between' | 'none';
      lessons: Lesson[];
      nextLessons: Lesson[];
      previous: Lesson[];
      minute: number;
      saved: boolean;
      hadLessons: boolean;
    }
  | undefined {
  if (schedules.length !== 1 || selectedDate !== omskToday(now)) return;
  const selected = schedules[0];
  if (!isGroup(selected.selection) && selected.selection.kind !== 'vuc') return;
  const snapshot = usableSnapshot(
    selected.snapshot,
    monday(selectedDate),
    now.getTime(),
  );
  const schedule = { ...selected, snapshot };
  if (!snapshot || comparisonIssue(schedule, selectedDate)) return;
  const saved = !!(snapshot.stale || selected.error);
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Omsk',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .format(now)
    .split(':')
    .map(Number);
  const minute = clock[0] * 60 + clock[1];
  const lessons = lessonsFor(schedule)
    .filter((lesson) => lesson.date === selectedDate)
    .sort((a, b) => a.start - b.start || a.end - b.end);
  const nextStart = lessons.find((lesson) => lesson.start > minute)?.start;
  const nextLessons = lessons.filter((lesson) => lesson.start === nextStart);
  const prior = lessons.filter((lesson) => lesson.start <= minute);
  const lastEnd = Math.max(...prior.map((lesson) => lesson.end));
  const previous = prior.filter((lesson) => lesson.end === lastEnd);
  const qualification = {
    minute,
    saved,
    hadLessons: lessons.length > 0,
    nextLessons,
    previous,
  };
  const active = lessons.filter(
    (lesson) => lesson.start <= minute && minute < lesson.end,
  );
  if (active.length)
    return {
      state: 'lesson',
      lessons: active,
      ...qualification,
      previous: active,
    };
  if (nextLessons.length) {
    return {
      ...qualification,
      state: 'between',
      lessons: nextLessons,
    };
  }
  return { state: 'none', lessons: [], ...qualification };
}
