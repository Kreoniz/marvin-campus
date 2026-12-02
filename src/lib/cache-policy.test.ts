import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  preferredSnapshot,
  activeSnapshotRefreshDelay,
  snapshotStaleTime,
  snapshotChangeAt,
  usableSnapshot,
  STALE_GRACE,
} from './cache-policy.ts';

test('a newer usable stored observation competes with an expired memory observation', () => {
  const week = '2026-10-26';
  const now = Date.parse('2026-10-28T07:00:00Z');
  const build = (checkedAt: string, expiresAt: string) => ({
    data: { lessons: [] },
    checkedAt,
    expiresAt,
    stale: false,
  });
  const expired = build('2026-10-27T06:00:00Z', '2026-10-27T06:30:00Z');
  const stored = build('2026-10-28T06:50:00Z', '2026-10-28T07:20:00Z');
  assert.equal(preferredSnapshot(expired, stored, week, now), stored);
  assert.equal(preferredSnapshot(stored, expired, week, now), stored);

  const failed = { ...stored, stale: true, warning: 'Источник недоступен.' };
  assert.equal(preferredSnapshot(failed, stored, week, now), failed);
});

test('an active observation schedules one check at freshness, without looping on a stale response or error', () => {
  const week = '2026-10-26';
  const received = Date.parse('2026-10-26T06:02:00Z');
  const expires = Date.parse('2026-10-26T06:30:00Z');
  const data = {
    data: {},
    checkedAt: '2026-10-26T06:00:00Z',
    expiresAt: '2026-10-26T06:30:00Z',
    stale: false,
  };
  const state = {
    data,
    dataUpdatedAt: received,
    fetchStatus: 'idle',
    error: null,
  };
  assert.equal(activeSnapshotRefreshDelay(state, week, expires - 50), 51);
  assert.equal(activeSnapshotRefreshDelay(state, week, expires + 5), 1);
  assert.equal(
    activeSnapshotRefreshDelay({ ...state, error: new Error() }, week, expires),
    false,
  );
  assert.equal(
    activeSnapshotRefreshDelay(
      { ...state, fetchStatus: 'fetching' },
      week,
      expires,
    ),
    false,
  );
  assert.equal(
    activeSnapshotRefreshDelay(
      { ...state, data: { ...data, stale: true } },
      week,
      expires,
    ),
    false,
  );
  assert.equal(
    activeSnapshotRefreshDelay(
      { ...state, dataUpdatedAt: expires + 1 },
      week,
      expires + 1,
    ),
    false,
  );
});
const checked = Date.parse('2026-10-12T02:00:00Z');
const snapshot = {
  data: [],
  checkedAt: new Date(checked).toISOString(),
  expiresAt: new Date(checked + 3600000).toISOString(),
  stale: false,
};
test('fetching an older snapshot does not renew freshness; a future week becoming current adopts thirty minutes', () => {
  assert.equal(
    snapshotStaleTime(
      snapshot,
      '2026-10-12',
      checked + 5 * 60000,
      '2026-10-12',
    ),
    25 * 60000,
  );
  assert.equal(
    snapshotStaleTime(
      snapshot,
      '2026-10-12',
      checked + 15 * 60000,
      '2026-10-12',
    ),
    15 * 60000,
  );
  assert.equal(
    snapshotStaleTime(
      snapshot,
      '2026-10-12',
      checked + 30 * 60000,
      '2026-10-12',
    ),
    0,
  );
  // Existing responses with a shorter server deadline keep that deadline.
  assert.equal(
    snapshotStaleTime(
      { ...snapshot, expiresAt: new Date(checked + 10 * 60000).toISOString() },
      '2026-10-12',
      checked + 15 * 60000,
      '2026-10-12',
    ),
    0,
  );
  assert.equal(
    snapshotStaleTime(
      snapshot,
      '2026-10-12',
      checked + 5 * 60000,
      '2026-10-05',
    ),
    55 * 60000,
  );
  assert.equal(
    snapshotStaleTime(
      { ...snapshot, stale: true },
      '2026-10-12',
      checked,
      '2026-10-05',
    ),
    0,
  );
});
test('offline fallback has the same hard cutoff as the server and preserves its check date', () => {
  const deadline = checked + 30 * 60000;
  const old = {
    ...snapshot,
    expiresAt: new Date(deadline).toISOString(),
    stale: true,
    warning: 'Нет сети.',
  };
  assert.equal(usableSnapshot(old, '2026-10-12', deadline + STALE_GRACE), old);
  assert.equal(
    usableSnapshot(old, '2026-10-12', deadline + STALE_GRACE + 1),
    undefined,
  );
});

test('snapshot transitions wake an idle view at freshness and hard expiry', () => {
  const deadline = checked + 30 * 60000;
  assert.equal(snapshotChangeAt(snapshot, '2026-10-12', checked), deadline + 1);
  const stale = usableSnapshot(snapshot, '2026-10-12', deadline + 1)!;
  assert.equal(stale.stale, true);
  assert.equal(stale.checkedAt, snapshot.checkedAt);
  assert.equal(stale.expiresAt, snapshot.expiresAt);
  assert.equal(
    snapshotChangeAt(stale, '2026-10-12', deadline + 1),
    deadline + STALE_GRACE + 1,
  );
  assert.equal(
    snapshotChangeAt(stale, '2026-10-12', deadline + STALE_GRACE + 1),
    undefined,
  );
  assert.equal(
    usableSnapshot(
      { ...snapshot, expiresAt: 'invalid' },
      '2026-10-12',
      checked,
    ),
    undefined,
  );
});

test('Monday wakes a future snapshot and applies the shorter current-week TTL', () => {
  const checked = Date.parse('2026-10-18T17:55:00Z'); // Sunday 23:55 in Omsk.
  const future = {
    ...snapshot,
    checkedAt: new Date(checked).toISOString(),
    expiresAt: new Date(checked + 3600000).toISOString(),
  };
  const midnight = Date.parse('2026-10-18T18:00:00Z');
  assert.equal(snapshotChangeAt(future, '2026-10-19', checked), midnight);
  assert.equal(
    snapshotChangeAt(future, '2026-10-19', midnight),
    checked + 30 * 60000 + 1,
  );
  assert.equal(
    usableSnapshot(future, '2026-10-19', checked + 11 * 60000)?.stale,
    false,
  );
  assert.equal(
    usableSnapshot(future, '2026-10-19', checked + 31 * 60000)?.stale,
    true,
  );
});
