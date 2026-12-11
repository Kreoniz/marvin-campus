import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  advanceCohort,
  cohortSchedules,
  LATE_REVEAL_MS,
} from './presentation-cohort.ts';
import type {
  GroupSchedule,
  GroupSelection,
  Snapshot,
  ScheduleData,
} from './types.ts';

const now = Date.parse('2026-10-26T03:00:00Z');
const week = '2026-10-26';
const snapshot = (
  name: string,
  expires = now + 60_000,
): Snapshot<ScheduleData> => ({
  data: { lessons: [], sourceLabel: name },
  checkedAt: new Date(now).toISOString(),
  expiresAt: new Date(expires).toISOString(),
  stale: false,
});
const row = (
  id: number,
  data?: Snapshot<ScheduleData>,
  fetching = true,
  error?: string,
): GroupSchedule & { selection: GroupSelection } => ({
  selection: { id, label: `ТСТ-${id}` },
  snapshot: data,
  loading: !data && !error,
  fetching,
  error,
});

test('the first usable snapshot appears immediately while other schedules are pending', () => {
  const first = snapshot('first'),
    second = snapshot('second');
  let state = advanceCohort(undefined, 'a', [row(1), row(2)], now).state;
  state = advanceCohort(
    state,
    'a',
    [row(1, first, false), row(2)],
    now + 450,
  ).state;
  assert.equal(state.entries?.[0].snapshot, first);
  const held = cohortSchedules(
    state,
    [row(1, first, false), row(2)],
    week,
    now + 450,
  );
  assert.equal(held[0].snapshot, first);
  assert.equal(held[0].loading, false);
  assert.equal(held[1].snapshot, undefined);
  assert.equal(held[1].loading, true);
  state = advanceCohort(
    state,
    'a',
    [row(1, first, false), row(2, second, false)],
    now + 900,
  ).state;
  assert.equal(state.entries?.length, 2);
  assert.deepEqual(
    cohortSchedules(state, state.entries!, week, now + 900).map(
      (entry) => entry.snapshot?.data.sourceLabel,
    ),
    ['first', 'second'],
  );
});

test('first arrivals bypass pending refreshes, replacements coalesce and failures settle immediately', () => {
  const a = snapshot('a'),
    b = snapshot('b');
  let state = advanceCohort(
    undefined,
    'a',
    [row(1), row(2), row(3)],
    now,
  ).state;
  const partial = [row(1, a, false), row(2), row(3)];
  state = advanceCohort(state, 'a', partial, now + 300).state;
  assert.equal(
    cohortSchedules(state, partial, week, now + 300).filter(
      (entry) => entry.snapshot,
    ).length,
    1,
  );
  const late = [row(1, a, false), row(2, b, false), row(3)];
  state = advanceCohort(state, 'a', late, now + 400).state;
  // Storage reads finish independently. A pending network request must not
  // withhold the first usable observation for a different source.
  assert.deepEqual(
    cohortSchedules(state, late, week, now + 400).map(
      (entry) => entry.snapshot,
    ),
    [a, b, undefined],
  );
  const newer = snapshot('newer');
  const refreshed = [row(1, newer, false), row(2, b, false), row(3)];
  state = advanceCohort(state, 'a', refreshed, now + 500).state;
  assert.equal(
    cohortSchedules(state, refreshed, week, now + 500)[0].snapshot,
    a,
  );
  state = advanceCohort(
    state,
    'a',
    refreshed,
    now + 500 + LATE_REVEAL_MS,
  ).state;
  assert.equal(state.entries?.[0].snapshot, newer);
  assert.equal(state.entries?.[1].snapshot, b);
  const failed = [
    row(1, a, false),
    row(2, b, false),
    row(3, undefined, false, 'Источник недоступен'),
  ];
  state = advanceCohort(state, 'a', failed, now + 4_000).state;
  assert.equal(state.entries?.[2].error, 'Источник недоступен');
  assert.equal(state.entries?.[2].snapshot, undefined);
});

test('new generations cannot retain old-week lessons, while reorder/subgroup changes stay immediate', () => {
  const a = snapshot('a'),
    b = snapshot('b');
  const ready = [row(1, a, false), row(2, b, false)];
  const state = advanceCohort(undefined, 'a', ready, now).state;
  const reordered = [
    { ...ready[1], selection: { ...ready[1].selection, subgroup: 22 } },
    ready[0],
  ];
  const same = advanceCohort(state, 'a', reordered, now + 1).state;
  assert.equal(same, state);
  assert.deepEqual(
    cohortSchedules(same, reordered, week, now + 1).map(
      (entry) => entry.selection.id,
    ),
    [2, 1],
  );
  assert.equal(
    cohortSchedules(same, reordered, week, now + 1)[0].selection.subgroup,
    22,
  );
  const next = advanceCohort(
    state,
    'new-week',
    [row(1), row(2)],
    now + 2,
  ).state;
  assert.equal(next.entries, undefined);
  assert.ok(
    cohortSchedules(next, [row(1), row(2)], '2026-11-02', now + 2).every(
      (entry) => !entry.snapshot,
    ),
  );
});

test('revalidation holds valid old data but cannot extend a held snapshot hard expiry', () => {
  const old = snapshot('old', now - 86_399_000);
  const fresh = snapshot('fresh');
  let state = advanceCohort(
    undefined,
    'same-week',
    [row(1, old, false), row(2, old, false)],
    now,
  ).state;
  const updating = [row(1, fresh, false), row(2, old, true)];
  state = advanceCohort(state, 'same-week', updating, now + 100).state;
  assert.equal(
    cohortSchedules(state, updating, week, now + 100)[0].snapshot?.data
      .sourceLabel,
    'old',
  );
  const expired = cohortSchedules(state, updating, week, now + 1_001);
  assert.equal(expired[0].snapshot, fresh);
  assert.equal(expired[1].snapshot, undefined);
  assert.match(expired[1].error!, /слишком старый/);
});

test('adding a schedule retains known same-week inputs without retaining removed or other-week inputs', () => {
  const a = snapshot('a'),
    b = snapshot('b');
  const ready = [row(1, a, false), row(2, b, false)];
  const state = advanceCohort(undefined, 'old-set', ready, now, week).state;
  const adding = [...ready, row(3)];
  const next = advanceCohort(state, 'new-set', adding, now + 100, week).state;
  assert.equal(
    cohortSchedules(next, adding, week, now + 100).filter(
      (entry) => entry.snapshot,
    ).length,
    2,
  );
  const removing = [ready[1], row(3)];
  const removed = advanceCohort(
    next,
    'removed',
    removing,
    now + 200,
    week,
  ).state;
  assert.deepEqual(
    cohortSchedules(removed, removing, week, now + 200).map(
      (entry) => entry.selection.id,
    ),
    [2, 3],
  );
  const moved = advanceCohort(
    removed,
    'new-week',
    [row(2), row(3)],
    now + 300,
    '2026-11-02',
  ).state;
  assert.ok(
    cohortSchedules(moved, [row(2), row(3)], '2026-11-02', now + 300).every(
      (entry) => !entry.snapshot,
    ),
  );
});
