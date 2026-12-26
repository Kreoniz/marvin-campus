import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
} from 'react';

export type MoveColumn = (order: string[], from: number, to: number) => void;

function itemAt(root: HTMLElement, target: EventTarget) {
  const button = (target as Element).closest<HTMLElement>('[data-drag-id]');
  if (!button || !root.contains(button)) return;
  const items = [...root.querySelectorAll<HTMLElement>('[data-sort-key]')];
  const from = items.findIndex((item) => item.contains(button));
  if (from < 0 || items.length < 2) return;
  return {
    button,
    items,
    from,
    order: items.map((item) => item.dataset.sortKey!),
  };
}

// Drag previews are local to the strip. Only a completed drop edits selection
// and history. The Day header shares the timetable's horizontal scroll position.
export function useColumnOrder(
  move: MoveColumn,
  vertical = false,
  scroller?: RefObject<HTMLElement | null>,
) {
  const cancel = useRef<() => void>(undefined);
  const suppress = useRef(false);
  const [announcement, announce] = useState('');
  useEffect(() => () => cancel.current?.(), []);
  function commit(item: NonNullable<ReturnType<typeof itemAt>>, to: number) {
    const { button, items, from, order } = item;
    if (!items[to] || from === to) return;
    move(order, from, to);
    announce(
      `${button.dataset.dragLabel ?? items[from].dataset.dragLabel}. Позиция ${to + 1} из ${items.length}.`,
    );
    requestAnimationFrame(() => {
      if (!button.isConnected) return;
      button.focus({ preventScroll: true });
      if (vertical || button.closest('[data-strip]'))
        button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }
  function onKeyDownCapture(e: KeyboardEvent<HTMLElement>) {
    if (!e.altKey || e.ctrlKey || e.metaKey) return;
    const back = vertical ? 'ArrowUp' : 'ArrowLeft',
      next = vertical ? 'ArrowDown' : 'ArrowRight';
    if (e.key !== back && e.key !== next) return;
    const item = itemAt(e.currentTarget, e.target);
    if (!item) return;
    e.preventDefault();
    e.stopPropagation();
    commit(item, item.from + (e.key === back ? -1 : 1));
  }
  function onPointerDownCapture(e: PointerEvent<HTMLElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    suppress.current = false;
    const root = e.currentTarget;
    const item = itemAt(root, e.target);
    if (!item) return;
    if (
      e.pointerType === 'touch' &&
      !(e.target as Element).closest('[data-grip]')
    )
      return;
    cancel.current?.();
    const { items, from } = item;
    const node = items[from],
      viewport =
        scroller?.current ??
        root.closest<HTMLElement>('[data-sort-scroll]') ??
        root;
    const id = e.pointerId,
      edge = vertical ? 'top' : 'left',
      size = vertical ? 'height' : 'width',
      axis = vertical ? 'clientY' : 'clientX';
    const offset = e[axis] - node.getBoundingClientRect()[edge];
    const start = e[axis];
    const scrollPosition = () =>
      vertical ? viewport.scrollTop : viewport.scrollLeft;
    const initial = scrollPosition();
    const boxes = items.map((el) => el.getBoundingClientRect());
    // On a two-line row the grip is above the visual midpoint. Crossing
    // the neighbouring grip must be sufficient to drop on that row.
    const targets = vertical
      ? items.map(
          (el, i) =>
            el.querySelector('[data-grip]')?.getBoundingClientRect() ??
            boxes[i],
        )
      : boxes;
    const gap = Math.max(0, boxes[1][edge] - boxes[0][edge] - boxes[0][size]);
    const pitch = boxes[from][size] + gap;

    let position = start,
      to = from,
      active = false,
      frame = 0,
      shift = 0;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    function paint() {
      const bounds = viewport.getBoundingClientRect();
      const left = bounds[edge],
        right = left + bounds[size];
      const delta = position < left + 22 ? -9 : position > right - 22 ? 9 : 0;
      if (delta) {
        if (vertical) viewport.scrollTop += delta;
        else viewport.scrollLeft += delta;
        if (!vertical && viewport !== root)
          root.scrollLeft = viewport.scrollLeft;
      }
      const rect = node.getBoundingClientRect();
      shift +=
        Math.min(right - rect[size], Math.max(left, position - offset)) -
        rect[edge];
      node.style.transform = vertical
        ? `translateY(${shift}px)`
        : `translateX(${shift}px)`;
      const last = to;
      to = from;
      for (const [index, other] of items.entries()) {
        if (index === from) continue;
        const box = targets[index];
        const threshold =
          (other.dataset.fixed
            ? box[edge]
            : box[edge] + initial - scrollPosition()) +
          box[size] * (index < from ? 0.6 : 0.4);
        if (index < from && position <= threshold) {
          to = index;
          break;
        }
        if (index > from && position >= threshold) to = index;
      }
      if (to !== last) {
        for (const [index, other] of items.entries()) {
          if (index === from) continue;
          const amount =
            index >= to && index < from
              ? pitch
              : index <= to && index > from
                ? -pitch
                : 0;
          other.style.transform = amount
            ? (vertical ? 'translateY(' : 'translateX(') + amount + 'px)'
            : '';
        }
      }
      if (delta) frame = requestAnimationFrame(paint);
    }
    function finish(apply = false) {
      controller.abort();
      cancel.current = undefined;
      cancelAnimationFrame(frame);
      if (!active) return;
      if (root.hasPointerCapture(id)) root.releasePointerCapture(id);
      // Capture the dragged position before removing its preview transform.
      if (apply && items.every((el) => root.contains(el))) commit(item!, to);
      delete node.dataset.moving;
      for (const el of items) el.style.removeProperty('transform');
      delete root.dataset.sorting;
    }
    function update(event: globalThis.PointerEvent) {
      if (event.pointerId !== id) return;
      position = event[axis];
      if (!active) {
        if (Math.abs(position - start) < 6) return;
        active = true;
        suppress.current = true;
        root.setPointerCapture(id);
        root.dataset.sorting = vertical ? 'y' : 'x';
        node.dataset.moving = '';
      }
      event.preventDefault();
      cancelAnimationFrame(frame);
      paint();
    }
    cancel.current = () => finish();
    window.addEventListener('pointermove', update, options);
    window.addEventListener(
      'pointerup',
      (event) => {
        if (event.pointerId !== id) return;
        if (active) update(event);
        finish(true);
      },
      options,
    );
    window.addEventListener(
      'pointercancel',
      (event) => {
        if (event.pointerId === id) finish();
      },
      options,
    );
    root.addEventListener(
      'lostpointercapture',
      (event) => {
        if (
          event.target === root &&
          event instanceof globalThis.PointerEvent &&
          event.pointerId === id
        )
          finish();
      },
      options,
    );
    window.addEventListener('blur', cancel.current, options);
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          finish();
        }
      },
      { ...options, capture: true },
    );
  }
  function onClickCapture(e: MouseEvent<HTMLElement>) {
    if (
      suppress.current &&
      e.detail &&
      e.currentTarget.contains(e.target as Node)
    ) {
      e.preventDefault();
      e.stopPropagation();
    }
    suppress.current = false;
  }
  return {
    announcement,
    handlers: { onPointerDownCapture, onClickCapture, onKeyDownCapture },
  };
}
