import { useLayoutEffect, useRef, type RefObject } from 'react';

const curve = 'cubic-bezier(.2,.8,.2,1)';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const items = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>('[data-motion]'),
];

// Only explicit layout changes move the columns. Refreshes and minute ticks
// leave the timetable still. Measure an interrupted motion at its current frame.
export function useBoardMotion(
  root: RefObject<HTMLElement | null>,
  day: string,
) {
  const previous = useRef(new Map<string, DOMRect>());
  const animations = useRef<Animation[]>([]);
  const lastDay = useRef(day);
  function capture() {
    const boxes = previous.current;
    boxes.clear();
    if (root.current && !reduced()) {
      for (const node of items(root.current))
        boxes.set(node.dataset.motion!, node.getBoundingClientRect());
    }
    for (const a of animations.current) a.cancel();
    animations.current = [];
  }
  useLayoutEffect(() => {
    const changed = lastDay.current !== day;
    const direction = lastDay.current < day ? 1 : -1;
    lastDay.current = day;
    const boxes = previous.current;
    const grid = root.current;
    if (!grid || reduced()) {
      boxes.clear();
      return;
    }
    if (changed) {
      boxes.clear();
      grid.querySelector('.board-timetable')?.animate(
        [
          { opacity: 0.55, translate: `${direction * 12}px 0` },
          { opacity: 1, translate: '0 0' },
        ],
        { duration: 165, easing: curve },
      );
    }
    if (!boxes.size) return;
    const moves = items(grid).map((node) => ({
      node,
      from: boxes.get(node.dataset.motion!),
      to: node.getBoundingClientRect(),
    }));
    for (const { node, from, to } of moves) {
      if (!from) {
        animations.current.push(
          node.animate(
            [
              { opacity: 0, translate: '10px 0' },
              { opacity: 1, translate: '0 0' },
            ],
            { duration: 200, easing: curve },
          ),
        );
        continue;
      }
      const dx = from.x - to.x,
        dy = from.y - to.y;
      if (
        Math.abs(dx) < 0.5 &&
        Math.abs(dy) < 0.5 &&
        Math.abs(from.width - to.width) < 0.5
      )
        continue;
      animations.current.push(
        node.animate(
          [
            { translate: `${dx}px ${dy}px`, width: from.width + 'px' },
            { translate: '0 0', width: to.width + 'px' },
          ],
          { duration: 210, easing: curve },
        ),
      );
    }
    boxes.clear();
  });
  return capture;
}
