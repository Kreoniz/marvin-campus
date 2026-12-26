import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lessonBlocks } from '../../../lib/lesson-layout.ts';
import { weekLayout } from './week-layout.ts';
import {
  boardLayout,
  boardCells,
  changeColumns,
  reorderColumns,
  weekLessonCount,
  weekRanges,
  overflowTimes,
  shownColumns,
} from './week-board.ts';
import { scheduleKey } from '../../../lib/schedule-ref.ts';
import type { GroupSchedule, Lesson, Selection } from '../../../lib/types.ts';
import {
  sourceLayout,
  sourceJump,
  eventAnchor,
  restoreEventAnchor,
  type SourceOccurrence,
} from './source-layout.ts';
const date = '2026-10-26';
const a: Selection = { id: 1, label: 'Г-А' };
const b: Selection = { id: 2, label: 'Г-Б' };
const teacher: Selection = {
  kind: 'lecturer',
  id: 1,
  label: 'Преподаватель А',
};
const room: Selection = { kind: 'auditorium', id: 1, label: '101' };
function event(id: string, start = 540, end = 630): Lesson {
  return {
    id,
    date,
    start,
    end,
    subject: `Предмет ${id}`,
    kind: 'Лекция',
    building: '',
    room: '101',
    teacher: '',
    remote: false,
    subgroups: [],
  };
}
function schedule(selection: Selection, lessons: Lesson[]): GroupSchedule {
  return {
    selection,
    snapshot: {
      data: { lessons, subgroups: [] },
      checkedAt: '',
      expiresAt: '',
      stale: false,
    },
  };
}

test('folding, pinning and restoring columns never remove the last open source', () => {
  const rows = [a, b, teacher];
  const keys = rows.map(scheduleKey);
  const [mine, other, tutor] = keys;
  const initial = shownColumns(rows, { folded: [] }, other);
  assert.deepEqual(initial.visible, [b, a, teacher]);
  const only = changeColumns(initial, keys, { type: 'only', key: mine });
  const single = shownColumns(rows, only, other);
  assert.deepEqual(
    changeColumns(single, keys, { type: 'toggle', key: mine }),
    only,
  );
  const pinned = changeColumns(single, keys, { type: 'pin', key: tutor });
  const shown = shownColumns(rows, pinned, other);
  assert.deepEqual(shown.visible, [teacher, a]);
  const folded = changeColumns(shown, keys, { type: 'toggle', key: tutor });
  const restored = changeColumns(shownColumns(rows, folded, other), keys, {
    type: 'all',
  });
  assert.deepEqual(shownColumns(rows, restored, other).visible, rows);
  assert.deepEqual(shownColumns([b], only, other).visible, [b]);
});

test('moving rendered columns preserves hidden positions and releases a displaced pin', () => {
  const rows = [a, room, b, teacher];
  const [first, , pinned, last] = rows.map(scheduleKey);
  const order = [pinned, first, last];
  const after = reorderColumns(rows, order, 2, 1, pinned);
  assert.deepEqual(after, { groups: [teacher, room, b, a], unpin: false });
  assert.deepEqual(reorderColumns(rows, order, 0, 2, pinned), {
    groups: [a, room, teacher, b],
    unpin: true,
  });
  assert.equal(reorderColumns(rows, order, 0, 0, pinned), undefined);
  assert.equal(reorderColumns([a, b], order, 0, 2, pinned), undefined);
});

test('seven-day ranges stack equal intervals without merging events or losing hidden members', () => {
  const blocks = lessonBlocks(
    [
      schedule(a, [event('joint')]),
      schedule(teacher, [event('joint'), event('overlap', 580, 650)]),
      schedule(b, [event('other'), event('parallel')]),
      schedule(room, [event('hidden', 700, 740)]),
    ],
    date,
  );
  const ranges = weekRanges(blocks, [b, teacher, a], 480, 0.8);
  assert.equal(ranges.length, 2);
  assert.notEqual(ranges[0].column, ranges[1].column);
  assert.deepEqual(
    ranges[0].events.map((e) => e.members),
    [[b], [teacher, a]],
  );
  // One shared class and a bundle of two distinct classes.
  assert.equal(weekLessonCount(ranges[0].events), 3);
  const times = overflowTimes(ranges, [b], 0.72);
  assert.deepEqual(
    times.map((t) => t.count),
    [2],
  );
  assert.deepEqual(
    times[0].events.map((e) => e.members),
    [[teacher, a], [teacher]],
  );
  assert.deepEqual(overflowTimes(ranges, [a, b, teacher], 0.72), []);
  const folded = weekRanges(blocks, [a], 480, 0.8);
  assert.equal(folded.length, 1);
  assert.deepEqual(folded[0].events[0].members, [a]);
  assert.equal(folded[0].events[0].block.members.length, 2);
});

test('column spans stop at frozen boundaries and reserve shared lessons for every collision', () => {
  const blocks = lessonBlocks(
    [
      schedule(a, [event('joint')]),
      schedule(teacher, [event('joint'), event('conflict', 550, 575)]),
      schedule(b, [event('unrelated')]),
      schedule(room, [event('joint')]),
    ],
    date,
  );
  const layout = boardLayout(blocks, [a, teacher, b, room], 480, 0.77);
  const cards = boardCells(layout, 0);
  const joint = cards.filter((c) => c.block.lesson.id === 'joint');
  assert.deepEqual(
    joint.map((c) => c.members),
    [[a, teacher], [room]],
  );
  assert.equal(joint[1].linkedTo, a);
  const pinned = boardCells(layout, 1);
  assert.equal(pinned.filter((c) => !c.linkedTo).length, blocks.length);
  assert.deepEqual(pinned[0].members, [a]);
  assert.equal(new Set(pinned.map((c) => c.slot)).size, pinned.length);
  const folded = boardCells(boardLayout(blocks, [room, teacher], 480, 0.77), 0);
  assert.deepEqual(folded[0].members, [room, teacher]);
  assert.equal(folded[0].block.members.length, 3);
});

test('personal week keeps shared lessons once and preserves distinct simultaneous triggers on expansion', () => {
  const rows = [
    schedule(b, [event('other'), event('shared', 640, 730)]),
    schedule(a, [event('mine'), event('shared', 640, 730)]),
  ];
  const blocks = lessonBlocks(rows, date);
  const personal = weekLayout(blocks, [b, a], 480, 0.72, true, scheduleKey(a));
  assert.deepEqual(
    personal.occurrences.map((item) => [item.block.lesson.id, item.display]),
    [
      ['mine', 'card'],
      ['other', 'rail'],
      ['shared', 'card'],
    ],
  );
  const expanded = weekLayout(blocks, [b, a], 480, 0.72, true);
  const [top, bottom, shared] = expanded.occurrences;
  assert.equal(top.display, 'card');
  assert.equal(bottom.display, 'card');
  assert.equal(top.member, b);
  assert.equal(bottom.member, a);
  assert.equal(top.top, bottom.top);
  assert.ok(top.left + Number(top.width) <= bottom.left);
  assert.equal(shared.block.members.length, 2);
  assert.equal(shared.display, 'card');
});

test('personal week reserves each friend’s position and keeps shared events selectable once', () => {
  const c: Selection = { id: 3, label: 'Г-В' };
  const d: Selection = { id: 4, label: 'Г-Г' };
  const blocks = lessonBlocks(
    [
      schedule(a, [event('own'), event('together', 640, 730)]),
      schedule(b, [event('friends'), event('together', 640, 730)]),
      schedule(c, [event('middle')]),
      schedule(d, [event('friends'), event('late', 640, 730)]),
    ],
    date,
  );
  const items = weekLayout(
    blocks,
    [b, a, c, d],
    480,
    1,
    true,
    scheduleKey(a),
  ).occurrences;
  assert.equal(items.length, 5);
  const item = (id: string) => items.find((i) => i.block.lesson.id === id)!;
  assert.deepEqual(item('friends').rail?.slots, [b, null, d]);
  assert.deepEqual(item('middle').rail?.slots, [c]);
  assert.equal(item('late').rail?.right, item('friends').rail?.right);
  assert.ok(item('middle').rail!.right > item('late').rail!.right);
  assert.equal(item('together').display, 'card');
  assert.equal(item('together').member, a);
  const expanded = weekLayout(blocks, [b, a, c, d], 480, 1, true);
  assert.deepEqual(
    new Set(expanded.occurrences.map((i) => i.block.identity)),
    new Set(items.map((i) => i.block.identity)),
  );
  assert.ok(expanded.occurrences.every((i) => i.display === 'card'));
  const partial = lessonBlocks(
    [schedule(a, [event('own')]), schedule(c, [event('middle')])],
    date,
  );
  const remaining = weekLayout(
    partial,
    [a, b, c, d],
    480,
    1,
    true,
    scheduleKey(a),
  );
  assert.equal(
    remaining.occurrences[1].rail?.right,
    item('middle').rail?.right,
  );
  const many = weekLayout(
    blocks,
    [a, b, c, d, { id: 5, label: 'Г-Д' }],
    480,
    1,
    true,
    scheduleKey(a),
  );
  assert.ok(many.occurrences.some((i) => i.display === 'rail'));
  const two = weekLayout(
    blocks,
    [a, b, c, d, { id: 5, label: 'Г-Д' }],
    480,
    1,
    true,
    scheduleKey(a),
    358,
    scheduleKey(d),
  );
  assert.equal(two.occurrences.length, blocks.length);
  const friend = two.occurrences.find((i) => i.block.lesson.id === 'friends')!;
  const own = two.occurrences.find((i) => i.block.lesson.id === 'own')!;
  assert.equal(friend.display, 'card');
  assert.equal(friend.member, d);
  assert.ok(friend.left >= own.left + Number(own.width));
  for (const i of two.occurrences) {
    if (i.rail)
      assert.ok(
        friend.left + Number(friend.width) <=
          two.width - i.rail.right - Number(i.width),
      );
  }
  assert.ok(two.width <= 358);
  const sharedPair = weekLayout(
    blocks,
    [a, b, c, d],
    480,
    1,
    true,
    scheduleKey(a),
    358,
    scheduleKey(b),
  );
  const pair = sharedPair.occurrences.filter(
    (i) => i.block.lesson.id === 'together',
  );
  assert.equal(pair.length, 1);
  assert.ok(Number(pair[0].width) > Number(own.width));
});

test('phone week preserves readable widths and holds their lanes while another group loads', () => {
  const groups = [a, b, { id: 3, label: 'Г-В' }, { id: 4, label: 'Г-Г' }];
  const rows = groups.map((group, i) =>
    schedule(group, [event(String(group.id), 540 + i, 630 + i)]),
  );
  const width = 328;
  const place = (known: GroupSchedule[]) =>
    weekLayout(
      lessonBlocks(known, date),
      groups,
      480,
      0.84,
      true,
      undefined,
      width,
    );
  const before = place([rows[2]]);
  const after = place(rows);
  assert.equal(after.occurrences.length, groups.length);
  assert.ok(after.lanes[2].left + after.lanes[2].width <= width);
  assert.ok(after.width > width);
  const third = after.occurrences.find((item) => item.member === groups[2])!;
  assert.equal(before.occurrences[0].left, third.left);
  assert.equal(before.occurrences[0].width, third.width);
  for (const [i, item] of after.occurrences.entries()) {
    assert.equal(item.display, 'card');
    assert.ok(item.left + Number(item.width) <= after.width);
    if (i) {
      const previous = after.occurrences[i - 1];
      assert.ok(previous.left + Number(previous.width) < item.left);
    }
  }
  // An extra sublane is real geometry, not a fifth source. Do not squeeze
  // it into a slot occupied by another group's lesson.
  const overflow = place([
    schedule(a, [event('early', 500, 575), event('late', 540, 630)]),
    ...rows.slice(1),
  ]);
  assert.equal(overflow.occurrences.length, 5);
  assert.equal(new Set(overflow.occurrences.map((item) => item.left)).size, 5);
  assert.ok(overflow.width > width);
});

test('four phone lanes fit when requested without merging mixed sources or hiding the fifth', () => {
  const c: Selection = { id: 3, label: 'Г-В' };
  const sources = [a, teacher, room, b, c];
  const rows = sources.map((source, i) => schedule(source, [event(String(i))]));
  const blocks = lessonBlocks(rows, date);
  const width = 352;
  const layout = weekLayout(
    blocks,
    sources,
    480,
    0.72,
    true,
    undefined,
    width,
    undefined,
    [],
    4,
  );
  assert.deepEqual(
    layout.lanes.map((lane) => lane.member),
    sources,
  );
  assert.equal(layout.occurrences.length, blocks.length);
  assert.ok(layout.lanes[3].left + layout.lanes[3].width <= width);
  assert.ok(layout.width > width);
  for (const [i, item] of layout.occurrences.entries()) {
    const lane = layout.lanes[i];
    assert.equal(item.left, lane.left);
    assert.ok(
      item.left + item.width <= (layout.lanes[i + 1]?.left ?? layout.width),
    );
  }
});

test('a short shared rail reserves the painted height for each participant', () => {
  const c: Selection = { id: 3, label: 'Г-В' };
  const blocks = lessonBlocks(
    [
      schedule(a, [event('own')]),
      schedule(b, [event('shared', 540, 545)]),
      schedule(c, [event('shared', 540, 545), event('next', 545, 550)]),
    ],
    date,
  );
  const items = weekLayout(
    blocks,
    [a, b, c],
    480,
    1,
    true,
    scheduleKey(a),
  ).occurrences;
  assert.equal(items.length, 3);
  assert.ok(items.every((item) => item.display === 'card'));
});

test('different end times, tiny events and parallel subgroups keep their established lanes', () => {
  for (const [first, second] of [
    [event('a'), event('b', 540, 620)],
    [event('a', 540, 545), event('b', 540, 545)],
  ]) {
    const blocks = lessonBlocks(
      [schedule(a, [first]), schedule(b, [second])],
      date,
    );
    const layout = weekLayout(blocks, [a, b], 480, 0.72, true);
    assert.ok(layout.occurrences.every((row) => row.display === 'card'));
  }
  const blocks = lessonBlocks(
    [
      schedule(a, [event('a')]),
      schedule(b, [event('b'), event('overlap', 580, 650)]),
    ],
    date,
  );
  const layout = weekLayout(blocks, [a, b], 480, 0.72, true, scheduleKey(a));
  assert.equal(layout.occurrences.length, 3);
  assert.ok(layout.occurrences.every((item) => item.display === 'card'));
});

test('one canonical card uses first-selected visible typed ownership without mutating calculation inputs', () => {
  for (const orderedLanes of [true, false]) {
    const input: GroupSchedule[] = [
      schedule(a, [event('shared')]),
      schedule(b, [event('other')]),
      schedule(teacher, [event('shared')]),
      schedule(room, [event('shared')]),
    ];
    const before = structuredClone(input);
    const blocks = lessonBlocks(input, date);
    const orders: Selection[][] = [
      [a, b, teacher, room, { id: 99, label: 'Без занятий' }],
      [room, teacher, b, a, { id: 99, label: 'Без занятий' }],
    ];
    for (const selected of orders) {
      const result = sourceLayout(blocks, selected, 480, 0.9, orderedLanes);
      assert.equal(result.occurrences.length, blocks.length);
      assert.equal(
        new Set(result.occurrences.map((o) => o.block.identity)).size,
        blocks.length,
      );
      const shared = result.occurrences.find(
        (o) => o.block.lesson.id === 'shared',
      )!;
      assert.equal(shared.member, selected[0]);
      assert.equal(shared.column, 0);
      assert.equal(shared.block.members.length, 3);
      assert.equal(result.columns, 2);
    }
    const promoted = sourceLayout(
      blocks,
      [teacher, room],
      480,
      0.9,
      orderedLanes,
    );
    assert.equal(promoted.occurrences.length, 1);
    assert.equal(promoted.occurrences[0].member, teacher);
    assert.deepEqual(input, before);
    const empty = sourceLayout([], [a, b], 480, 0.9, orderedLanes);
    assert.deepEqual(empty.occurrences, []);
    assert.ok(Number.isFinite(empty.width));
  }
});

test('three or thirty shared-only selections use one card and one lane', () => {
  for (const orderedLanes of [true, false]) {
    for (const count of [3, 30]) {
      const selected = Array.from({ length: count }, (_, i): Selection => ({
        id: i + 1,
        label: `Г-${i + 1}`,
      }));
      const blocks = lessonBlocks(
        selected.map((s) => schedule(s, [event('shared')])),
        date,
      );
      const result = sourceLayout(blocks, selected, 480, 1, orderedLanes);
      assert.equal(result.occurrences.length, 1);
      assert.equal(result.columns, 1);
      assert.equal(result.occurrences[0].block.members.length, count);
    }
  }
});

test('compact: different sources reuse free space between nonoverlapping lessons without identity columns or kind gaps', () => {
  const blocks = lessonBlocks(
    [
      schedule(a, [event('a-early', 480, 540), event('a-late', 800, 860)]),
      schedule(teacher, [event('t-middle', 600, 660)]),
      schedule(room, [event('r-last', 700, 760)]),
    ],
    date,
  );
  const result = sourceLayout(blocks, [a, teacher, room], 480, 0.72, false);
  assert.equal(result.columns, 1);
  assert.deepEqual(
    result.occurrences.map((o) => o.column),
    [0, 0, 0, 0],
  );
});

test('compact: simultaneous events follow selected order and retain affinity only in existing free lanes', () => {
  const c: Selection = { id: 3, label: 'Г-В' };
  const blocks = lessonBlocks(
    [
      schedule(a, [event('a1', 480, 540), event('a2', 560, 620)]),
      schedule(b, [event('b1', 480, 550), event('b2', 551, 610)]),
      schedule(c, [event('bridge', 480, 700)]),
    ],
    date,
  );
  for (const selected of [
    [a, b, c],
    [c, b, a],
  ]) {
    const result = sourceLayout(blocks, selected, 480, 0.9, false);
    assert.equal(result.columns, 3);
    assert.deepEqual(
      result.occurrences.slice(0, 3).map((o) => scheduleKey(o.member)),
      selected.map(scheduleKey),
    );
    assert.deepEqual(
      result.occurrences.slice(0, 3).map((o) => o.column),
      [0, 1, 2],
    );
    const firstB = result.occurrences.find((o) => o.block.lesson.id === 'b1')!;
    assert.equal(
      result.occurrences.find((o) => o.block.lesson.id === 'b2')!.column,
      firstB.column,
    );
    for (const o of result.occurrences) assert(o.column < 3);
  }
});

test('short, semantic and same-source overlaps stay safe at Day and Week scales', () => {
  for (const scale of [0.72, 1]) {
    const blocks = lessonBlocks(
      [
        schedule(a, [
          event('short1', 480, 485),
          event('short2', 485, 490),
          event('overlap', 486, 600),
        ]),
        schedule(teacher, [event('short1', 480, 485)]),
      ],
      date,
    );
    const result = sourceLayout(blocks, [teacher, a], 480, scale);
    assert.equal(result.columns, 3);
    assert.equal(result.occurrences.length, 3);
    for (const [i, x] of result.occurrences.entries())
      for (const y of result.occurrences.slice(i + 1)) {
        const painted = x.top < y.top + y.height && y.top < x.top + x.height;
        const semantic =
          x.block.lesson.start < y.block.lesson.end &&
          y.block.lesson.start < x.block.lesson.end;
        if (painted || semantic) assert.notEqual(x.column, y.column);
      }
  }
});

test('chooser reaches an actual shared card after owner solo, or own first occurrence when present', () => {
  const blocks = lessonBlocks(
    [
      schedule(a, [event('solo', 480, 540), event('shared', 600, 690)]),
      schedule(b, [event('shared', 600, 690)]),
      schedule(teacher, [
        event('shared', 600, 690),
        event('teacher-solo', 800, 890),
      ]),
    ],
    date,
  );
  const result = sourceLayout(blocks, [a, b, teacher], 480, 1);
  assert.equal(sourceJump(result, scheduleKey(a))!.block.lesson.id, 'solo');
  assert.equal(sourceJump(result, scheduleKey(b))!.block.lesson.id, 'shared');
  assert.ok(
    sourceJump(result, scheduleKey(b))!.block.members.some(
      (m) => scheduleKey(m) === scheduleKey(b),
    ),
  );
  assert.equal(
    sourceJump(result, scheduleKey(teacher))!.block.lesson.id,
    'teacher-solo',
  );
  assert.equal(sourceJump(result, 'rasp:group:999'), undefined);
});

test('event anchoring survives reorder, width contraction and removal with typed-source fallback', () => {
  const blocks = lessonBlocks(
    [
      schedule(a, [event('a')]),
      schedule(teacher, [event('t')]),
      schedule(room, [event('r')]),
    ],
    date,
  );
  const before = sourceLayout(blocks, [a, teacher, room], 480, 1);
  const entry = before.occurrences.find((o) => o.member === teacher)!;
  const anchor = eventAnchor(before, entry.left - 9)!;
  assert.equal(anchor.identity, entry.block.identity);
  const reordered = sourceLayout(blocks, [teacher, room, a], 480, 1);
  assert.equal(restoreEventAnchor(anchor, reordered), 0);
  const reduced = sourceLayout(blocks, [teacher], 480, 1);
  assert.equal(restoreEventAnchor({ ...anchor, offset: 400 }, reduced), 9);
  assert.equal(restoreEventAnchor(anchor, sourceLayout([], [], 480, 1)), 0);
  assert.equal(restoreEventAnchor(undefined, reduced), undefined);
});

test('compact: affinity reclaims a lower free lane after a temporary overlap ends', () => {
  const blocks = lessonBlocks(
    [
      schedule(a, [event('long', 480, 1100)]),
      schedule(teacher, [event('late-teacher', 800, 860)]),
      schedule(room, [
        event('early-room', 480, 600),
        event('overlap-room', 800, 860),
        event('last-room', 900, 960),
      ]),
    ],
    date,
  );
  const result = sourceLayout(blocks, [a, teacher, room], 480, 1, false);
  assert.equal(result.columns, 3);
  assert.deepEqual(
    result.occurrences.filter((o) => o.member === room).map((o) => o.column),
    [1, 2, 1],
  );
});

test('a clamped jump anchors the focused event rather than a disappearing left neighbor', () => {
  const refs = Array.from({ length: 8 }, (_, i): Selection =>
    i === 5 || i === 6
      ? { kind: 'lecturer', id: i, label: `П-${i}` }
      : { id: i, label: `Г-${i}` },
  );
  const blocks = lessonBlocks(
    refs.map((s, i) => schedule(s, [event(`anchor-${i}`)])),
    date,
  );
  const before = sourceLayout(blocks, refs, 480, 1);
  const last = before.occurrences.at(-1)!;
  const anchor = eventAnchor(before, 704, last.block.identity)!;
  assert.equal(anchor.identity, last.block.identity);
  const after = sourceLayout(
    blocks,
    refs.filter((s) => s.kind !== 'lecturer'),
    480,
    1,
  );
  assert.equal(
    restoreEventAnchor(anchor, after),
    after.occurrences.at(-1)!.left - 9,
  );
});

test('default keeps distinct source bands in selection order for the whole date', () => {
  const blocks = lessonBlocks(
    [
      schedule(a, [event('a-early', 480, 540), event('a-late', 900, 960)]),
      schedule(teacher, [event('teacher', 600, 690)]),
      schedule(room, [event('room', 700, 790)]),
    ],
    date,
  );
  const before = structuredClone(blocks);
  for (const selected of [
    [a, teacher, room],
    [room, a, teacher],
  ] as Selection[][]) {
    const layout = sourceLayout(blocks, selected, 480, 1);
    assert.equal(layout.columns, 3);
    for (const entry of layout.occurrences) {
      assert.equal(entry.column, selected.indexOf(entry.member));
      assert.equal(entry.left, 9 + selected.indexOf(entry.member) * 166);
    }
    assert.equal(sourceLayout(blocks, selected, 480, 1, false).columns, 1);
  }
  assert.deepEqual(blocks, before);
});

test('ordered mixed unique/shared bands reserve only owned geometry and internal painted overlaps', () => {
  for (const scale of [0.72, 1]) {
    const blocks = lessonBlocks(
      [
        schedule(a, [
          event('solo', 480, 485),
          event('next', 485, 490),
          event('shared', 600, 690),
        ]),
        schedule(b, [event('shared', 600, 690)]),
        schedule(teacher, [
          event('shared', 600, 690),
          event('teacher', 480, 540),
        ]),
        schedule(room, [event('room', 800, 890)]),
      ],
      date,
    );
    const layout = sourceLayout(blocks, [a, b, teacher, room], 480, scale);
    assert.equal(layout.columns, 4); // two painted sublanes + teacher + room
    assert.equal(layout.cardWidth, 144);
    assert.equal(layout.occurrences.length, 5);
    assert.deepEqual(
      layout.occurrences.filter((e) => e.member === a).map((e) => e.column),
      [0, 1, 0],
    );
    assert.equal(
      layout.occurrences.find((e) => e.member === teacher)!.column,
      2,
    );
    assert.equal(layout.occurrences.find((e) => e.member === room)!.column, 3);
    assert(!layout.occurrences.some((e) => e.member === b));
    assert.equal(sourceJump(layout, scheduleKey(b))!.block.lesson.id, 'shared');
    const promoted = sourceLayout(blocks, [teacher, room], 480, scale);
    assert.equal(sourceJump(promoted, scheduleKey(teacher))!.member, teacher);
    assert.equal(promoted.columns, 2);
  }
});

test('density follows occupied lanes in compact mode and retained source bands in ordered mode', () => {
  let previousWidth = Infinity;
  for (const count of [2, 3, 5, 8, 30]) {
    const selected = Array.from({ length: count }, (_, i): Selection => ({
      id: i + 1,
      label: `Г-${i}`,
    }));
    const sequential = lessonBlocks(
      selected.map((s, i) =>
        schedule(s, [event(`owned-${i}`, 480 + i * 30, 500 + i * 30)]),
      ),
      date,
    );
    const concurrent = lessonBlocks(
      selected.map((s, i) => schedule(s, [event(`owned-${i}`)])),
      date,
    );
    const ordered = sourceLayout(sequential, selected, 480, 1);
    const compact = sourceLayout(sequential, selected, 480, 1, false);
    const overlapping = sourceLayout(concurrent, selected, 480, 1, false);
    assert.equal(ordered.columns, count);
    assert.equal(compact.columns, 1);
    assert.equal(overlapping.columns, count);
    assert.equal(ordered.cardWidth, overlapping.cardWidth);
    assert.equal(ordered.width, overlapping.width);
    assert.ok(ordered.cardWidth <= previousWidth);
    assert.ok(compact.cardWidth >= ordered.cardWidth);
    assert.ok(compact.width < ordered.width);
    if (count === 30) assert.ok(ordered.cardWidth < compact.cardWidth);
    for (const layout of [ordered, compact, overlapping])
      for (const entry of layout.occurrences) {
        assert.ok(entry.left >= 0);
        assert.ok(entry.left + layout.cardWidth <= layout.width);
      }
    previousWidth = ordered.cardWidth;
  }
});

test('shared jump and focused event anchor survive mode switch and contraction', () => {
  const blocks = lessonBlocks(
    [
      schedule(a, [event('early', 480, 540), event('shared', 900, 960)]),
      schedule(b, [event('shared', 900, 960)]),
      schedule(teacher, [event('teacher', 600, 690)]),
      schedule(room, [event('room', 700, 790)]),
    ],
    date,
  );
  for (const ordered of [true, false]) {
    const layout = sourceLayout(blocks, [a, b, teacher, room], 480, 1, ordered);
    const focused: SourceOccurrence = sourceJump(layout, scheduleKey(room))!;
    const anchor: ReturnType<typeof eventAnchor> = eventAnchor(
      layout,
      focused.left - 9,
      focused.block.identity,
    )!;
    const switched = sourceLayout(
      blocks,
      [a, b, teacher, room],
      480,
      1,
      !ordered,
    );
    assert.equal(
      restoreEventAnchor(anchor, switched),
      sourceJump(switched, scheduleKey(room))!.left - 9,
    );
    assert.equal(
      sourceJump(switched, scheduleKey(b))!.block.lesson.id,
      'shared',
    );
  }
});

test('an expanded shared card stays aligned with both headings, including a pending neighbour', () => {
  const third: Selection = { id: 3, label: 'Г-В' };
  const blocks = lessonBlocks(
    [schedule(a, [event('joint')]), schedule(b, [event('joint')])],
    date,
  );
  const layout = weekLayout(
    blocks,
    [a, b, third],
    480,
    0.72,
    true,
    undefined,
    360,
  );
  assert.deepEqual(
    layout.lanes.map((l) => l.member),
    [a, b, third],
  );
  const [card] = layout.occurrences;
  assert.equal(card.left, layout.lanes[0].left);
  assert.ok(card.left + card.width > layout.lanes[1].left);
  assert.ok(card.left + card.width <= layout.lanes[2].left);
  const focus = weekLayout(
    blocks,
    [third, a, b],
    480,
    0.72,
    true,
    scheduleKey(b),
    360,
    scheduleKey(a),
  );
  assert.deepEqual(
    focus.lanes.map((l) => l.member),
    [b, a, third],
  );
  assert.ok(
    focus.occurrences[0].left + focus.occurrences[0].width <=
      focus.lanes[2].left,
  );
  assert.equal(weekLayout(blocks, [a, b], 480, 0.72, false).lanes.length, 0);
});

test('mixed week folds individual sources without losing shared lessons or overlapping rail hits', () => {
  const c: Selection = { id: 3, label: 'Г-В' };
  const d: Selection = { id: 4, label: 'Г-Г' };
  const rows = [
    schedule(a, [event('joint')]),
    schedule(b, [event('b')]),
    schedule(c, [event('c')]),
    schedule(d, [event('d')]),
    schedule(teacher, [event('joint'), event('lesson', 650, 740)]),
    schedule(room, [event('r'), event('overlap', 550, 640)]),
  ];
  const sources = rows.map((r) => r.selection);
  const blocks = lessonBlocks(rows, date);
  const folded = sources.slice(1).map(scheduleKey);
  const display = (keys: string[]) =>
    weekLayout(
      blocks,
      sources,
      480,
      0.72,
      true,
      undefined,
      358,
      undefined,
      keys,
    );
  const layout = display(folded);
  assert.ok(layout.width <= 358);
  assert.equal(layout.occurrences.length, blocks.length);
  const joint = layout.occurrences.filter((e) => e.block.lesson.id === 'joint');
  assert.equal(joint.length, 1);
  assert.equal(joint[0].display, 'card');
  assert.deepEqual(joint[0].block.members, [a, teacher]);
  const rooms = layout.occurrences.filter((e) => e.member === room);
  assert.ok(rooms.every((e) => e.rail));
  assert.notEqual(rooms[0].rail?.right, rooms[1].rail?.right);
  const reverse = display([scheduleKey(a)]);
  assert.equal(
    reverse.occurrences.find((e) => e.block.lesson.id === 'joint')!.member,
    teacher,
  );
  assert.equal(
    reverse.occurrences.find((e) => e.block.lesson.id === 'b')!.display,
    'card',
  );
  assert.ok(display([]).occurrences.every((e) => e.display === 'card'));
});
