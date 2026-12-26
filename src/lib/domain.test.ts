import {
  availableWindow,
  intersections,
  semester,
  weekRange,
} from './planner.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  compareDay,
  comparisonIssue,
  comparisonScope,
  forSelection,
  lessonsFor,
} from './domain.ts';
import { addDays, monday, omskToday } from './dates.ts';
import type {
  GroupSchedule,
  GroupSelection,
  Snapshot,
  Week,
  Lesson,
} from './types.ts';

const date = '2026-10-12';
const lesson = (
  start: number,
  end: number,
  fields: Partial<Lesson> = {},
): Lesson => ({
  id: '1',
  date,
  start,
  end,
  subject: 'Математика',
  kind: 'Лекция',
  building: 'УЛК-1',
  room: '155',
  teacher: '',
  remote: false,
  subgroups: [],
  ...fields,
});
const group = (
  id: number,
  lessons: Lesson[],
  subgroup?: number,
): GroupSchedule & { selection: GroupSelection; snapshot: Snapshot<Week> } => ({
  selection: { id, label: `Г-${id}`, subgroup },
  snapshot: {
    data: { groupId: id, lessons, subgroups: [] },
    checkedAt: '',
    expiresAt: '',
    stale: false,
  },
});

test('presence includes breaks, uses every group, and free time subtracts remote lessons', () => {
  const result = compareDay(
    [
      group(1, [
        lesson(480, 540),
        lesson(720, 780),
        lesson(600, 630, { remote: true }),
      ]),
      group(2, [lesson(510, 570), lesson(750, 810)]),
      group(3, [lesson(540, 600), lesson(690, 750)]),
    ],
    date,
  );
  assert.deepEqual(result.presence, [{ start: 540, end: 750 }]);
  assert.deepEqual(result.free, [{ start: 630, end: 690 }]);
});
test('remote edge lessons do not extend presence; remote-only group prevents presence', () => {
  assert.deepEqual(
    compareDay(
      [
        group(1, [lesson(400, 450, { remote: true }), lesson(600, 660)]),
        group(2, [lesson(500, 700)]),
      ],
      date,
    ).presence,
    [{ start: 600, end: 660 }],
  );
  const remote = lesson(600, 660, { remote: true });
  const result = compareDay([group(1, [remote]), group(2, [remote])], date);
  assert.deepEqual(result.presence, []);
  assert.equal(result.lessons.length, 1);
});
test('touching intervals have no duration; absence differs from a source error', () => {
  assert.deepEqual(
    compareDay(
      [group(1, [lesson(480, 540)]), group(2, [lesson(540, 600)])],
      date,
    ).presence,
    [],
  );
  assert.equal(compareDay([group(1, []), group(2, [])], date).complete, true);
  assert.equal(
    compareDay(
      [
        group(1, []),
        { selection: { id: 2, label: 'Г-2' }, error: 'Unavailable' },
      ],
      date,
    ).complete,
    false,
  );
});
test('a group without onsite lessons prevents common presence for all selected groups', () => {
  const first = group(1, [lesson(580, 885)]);
  const second = group(2, [lesson(480, 1000)]);
  assert.deepEqual(compareDay([first, second], date).presence, [
    { start: 580, end: 885 },
  ]);
  for (const third of [
    group(3, []),
    group(3, [lesson(600, 660, { remote: true })]),
  ]) {
    const result = compareDay([first, second, third], date);
    assert.equal(result.complete, true);
    assert.deepEqual(result.presence, []);
    assert.deepEqual(result.free, []);
  }
});
test('a subgroup preserves group/stream lessons and excludes other subgroups', () => {
  const lessons = [
    lesson(480, 540),
    lesson(600, 660, { subgroups: [10] }),
    lesson(720, 780, { subgroups: [11] }),
  ];
  assert.equal(forSelection(lessons).length, 3);
  assert.deepEqual(
    forSelection(lessons, 10).map((l) => l.start),
    [480, 600],
  );
});

test('unresolved subgroup is excluded, never interpreted as free time', () => {
  const edges = [lesson(480, 540), lesson(720, 780)];
  const unresolved = group(1, [
    ...edges,
    lesson(540, 720, { subgroups: [12] }),
  ]);
  unresolved.selection.subgroupNumber = 2;
  unresolved.snapshot!.data.subgroups = [{ id: 12, label: 'Подгруппа 12' }];
  const second = group(2, edges);
  assert.equal(comparisonIssue(unresolved), 'subgroup');
  assert.deepEqual(lessonsFor(unresolved), edges);
  assert.deepEqual(compareDay([unresolved, second], date), {
    presence: [],
    free: [],
    lessons: [],
    complete: false,
  });
  const third = group(3, edges);
  const scope = comparisonScope([unresolved, second, third]);
  assert.deepEqual(
    scope.included.map((g) => g.selection.id),
    [2, 3],
  );
  assert.deepEqual(
    scope.excluded.map((g) => g.selection.id),
    [1],
  );
  const partial = compareDay([unresolved, second, third], date);
  assert.equal(partial.complete, false);
  assert.deepEqual(partial.presence, [{ start: 480, end: 780 }]);
  assert.deepEqual(partial.free, [{ start: 540, end: 720 }]);
  unresolved.selection.subgroup = 12;
  const resolved = compareDay([unresolved, second, third], date);
  assert.equal(resolved.complete, true);
  assert.deepEqual(resolved.free, []);
});

test('a stale saved subgroup cannot publish a false complete 09:00–12:00 window', () => {
  const edges = [lesson(480, 540), lesson(720, 780)];
  const selected = group(
    1,
    [...edges, lesson(540, 720, { subgroups: [12] })],
    99,
  );
  selected.selection.subgroupNumber = 2;
  selected.snapshot.data.subgroups = [{ id: 12, label: 'Г-1/2' }];
  const result = compareDay([selected, group(2, edges)], date);
  assert.deepEqual(result.free, []);
  assert.equal(result.complete, true);
  assert.equal(comparisonIssue(selected), undefined);
  assert.deepEqual(lessonsFor(selected), selected.snapshot.data.lessons);
  // With only a raw ID there is no public identity to remap. Preserve that
  // link, but do not claim a free window from an unverified filter.
  selected.selection.subgroupNumber = undefined;
  assert.equal(comparisonIssue(selected), 'subgroup');
  assert.equal(compareDay([selected, group(2, edges)], date).complete, false);
  assert.deepEqual(lessonsFor(selected), edges);
  assert.equal(selected.selection.subgroup, 99);
});

test('partial comparisons retain valid empty, remote-only and saved schedules', () => {
  const missing: GroupSchedule = {
    selection: { id: 1, label: 'Г-1' },
    error: 'Unavailable',
  };
  const second = group(2, [lesson(480, 540), lesson(720, 780)]);
  const saved = group(3, [lesson(480, 540), lesson(720, 780)]);
  saved.snapshot!.stale = true;
  saved.error = 'Source unavailable';
  assert.deepEqual(compareDay([missing, second, saved], date).free, [
    { start: 540, end: 720 },
  ]);
  for (const fourth of [
    group(4, []),
    group(4, [lesson(600, 660, { remote: true })]),
  ]) {
    assert.equal(
      comparisonScope([missing, second, saved, fourth]).included.length,
      3,
    );
    assert.deepEqual(
      compareDay([missing, second, saved, fourth], date).presence,
      [],
    );
  }
  const empty = group(5, []);
  empty.selection.subgroupNumber = 2;
  assert.equal(comparisonIssue(empty), undefined);
  assert.equal(compareDay([empty, second], date).complete, true);
  empty.selection.subgroup = 12;
  assert.equal(comparisonIssue(empty), undefined);
  assert.equal(empty.selection.subgroupNumber, 2);
  empty.selection.subgroupNumber = undefined;
  assert.equal(comparisonIssue(empty), undefined);
  assert.equal(compareDay([empty, second], date).complete, true);
  // RUZ catalogues contain only this week's subgroups. A missing /2 is
  // compatible with a successful week containing only /1 and whole-group work.
  const otherWeek = group(
    6,
    [lesson(480, 540), lesson(540, 720, { subgroups: [11] })],
    12,
  );
  otherWeek.selection.subgroupNumber = 2;
  otherWeek.snapshot.data.subgroups = [{ id: 11, label: 'Г-6/1' }];
  assert.equal(comparisonIssue(otherWeek), undefined);
  assert.deepEqual(lessonsFor(otherWeek), [otherWeek.snapshot.data.lessons[0]]);
  assert.equal(compareDay([otherWeek, second], date).complete, true);
  otherWeek.selection.subgroupNumber = undefined;
  assert.equal(comparisonIssue(otherWeek), 'subgroup');
  assert.deepEqual(lessonsFor(otherWeek), [otherWeek.snapshot.data.lessons[0]]);
  assert.deepEqual(compareDay([missing], date).free, []);
});

test('ambiguous public subgroup identities cannot become a complete comparison', () => {
  const whole = lesson(720, 780);
  const ambiguous = group(1, [lesson(480, 540, { subgroups: [12] }), whole]);
  ambiguous.selection.subgroupNumber = 2;
  ambiguous.snapshot!.data.subgroups = [
    { id: 12, label: 'Г-1/2' },
    { id: 13, label: 'Г-1/2' },
  ];
  assert.equal(comparisonIssue(ambiguous), 'subgroup');
  assert.equal(compareDay([ambiguous, group(2, [])], date).complete, false);
  // A saved positive ID must not bypass an actual identity conflict either.
  ambiguous.selection.subgroup = 12;
  assert.equal(comparisonIssue(ambiguous), 'subgroup');
  assert.deepEqual(lessonsFor(ambiguous), [whole]);
  assert.equal(compareDay([ambiguous, group(2, [])], date).complete, false);
  ambiguous.selection.subgroupNumber = undefined;
  assert.equal(comparisonIssue(ambiguous), undefined);
  assert.deepEqual(lessonsFor(ambiguous), ambiguous.snapshot!.data.lessons);
});
test('common events need matching source identity and details across all groups', () => {
  const shared = lesson(480, 540);
  assert.equal(
    compareDay(
      [group(1, [shared]), group(2, [shared]), group(3, [shared])],
      date,
    ).lessons.length,
    1,
  );
  for (const change of [{ id: '2' }, { room: '156' }, { id: '' }])
    assert.equal(
      compareDay(
        [group(1, [shared]), group(2, [lesson(480, 540, change)])],
        date,
      ).lessons.length,
      0,
    );
  assert.equal(
    compareDay([group(1, [shared]), group(2, [shared]), group(3, [])], date)
      .lessons.length,
    0,
  );
});
test('today and week follow Omsk even when the browser is in another timezone', () => {
  assert.equal(omskToday(new Date('2026-10-11T18:01:00Z')), date);
  assert.equal(monday('2026-10-11'), '2026-10-05');
  assert.equal(addDays('2026-12-28', 6), '2027-01-03');
});

test('meeting suggestions use remaining time, skip past breaks and require complete days', () => {
  const members = [
    group(1, [
      lesson(580, 670),
      lesson(695, 785),
      lesson(795, 885),
      lesson(910, 1000),
    ]),
    group(2, [lesson(580, 670), lesson(910, 1000)]),
  ];
  assert.deepEqual(availableWindow(members, date, date, 773, 0)?.interval, {
    start: 785,
    end: 795,
  });
  assert.deepEqual(availableWindow(members, date, date, 773, 20)?.interval, {
    start: 885,
    end: 910,
  });
  assert.deepEqual(availableWindow(members, date, date, 790, 5)?.interval, {
    start: 790,
    end: 795,
  });
  assert.equal(availableWindow(members, date, date, 790, 26), undefined);
  assert.equal(
    availableWindow(
      [...members, { selection: { id: 3, label: 'В' } }],
      date,
      date,
      773,
      0,
    ),
    undefined,
  );
  for (const row of members)
    row.snapshot.data.lessons.push(
      lesson(600, 680, { date: addDays(date, 1) }),
      lesson(710, 800, { date: addDays(date, 1) }),
    );
  assert.equal(
    availableWindow(members, date, date, 920, 20)?.date,
    addDays(date, 1),
  );
});
test('semester overlaps preserve identity, exclude adjacent times and never claim unknown coverage', () => {
  const a = group(1, [
    lesson(540, 600),
    lesson(630, 710, { id: '2' }),
    lesson(810, 900, { id: '' }),
  ]);
  const b = group(2, [
    lesson(540, 600),
    lesson(600, 680, { id: '3' }),
    lesson(810, 900, { id: '' }),
  ]);
  const result = intersections([a, b], date)!;
  assert.deepEqual(
    result.parallel.map((m) => [m.start, m.end, m.shared]),
    [
      [540, 600, true],
      [630, 680, false],
      [810, 900, false],
    ],
  );
  assert.equal(intersections([a, { selection: b.selection }], date), undefined);
  assert.deepEqual(intersections([a, group(2, [])], date)?.parallel, []);
  assert.equal(
    intersections(
      [a, { ...b, selection: { kind: 'auditorium', id: 10, label: '1' } }],
      date,
    ),
    undefined,
  );
});
test('a possible visit uses a physical teaching boundary during the group day and respects remote classes', () => {
  const a = group(1, [
    lesson(540, 600),
    lesson(720, 800),
    lesson(600, 630, { remote: true }),
  ]);
  const tutor = {
    ...group(3, [
      lesson(620, 690, { room: '204' }),
      lesson(700, 765, { remote: true }),
    ]),
    selection: { kind: 'lecturer' as const, id: 5, label: 'П.' },
  };
  assert.deepEqual(
    intersections([tutor, a], date)?.visits.map((v) => [
      v.start,
      v.end,
      v.lesson.room,
      v.before,
    ]),
    [[690, 700, '204', false]],
  );
  assert.deepEqual(
    intersections(
      [group(1, [lesson(540, 600), lesson(720, 800)]), tutor],
      date,
    )?.visits.map((v) => v.before),
    [true, false],
  );
});
test('editable semester bounds include both partial weeks, including January across years', () => {
  assert.deepEqual(semester('2027-01-11'), {
    from: '2026-09-01',
    to: '2027-01-31',
  });
  assert.deepEqual(weekRange('2027-01-31', '2027-02-01'), [
    '2027-01-25',
    '2027-02-01',
  ]);
  assert.deepEqual(weekRange(date, '2027-11-30'), []);
  assert.deepEqual(weekRange(date, '2026-02-30'), []);
});
