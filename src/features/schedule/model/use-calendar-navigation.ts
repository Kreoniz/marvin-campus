import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import {
  dayAnchor,
  leadingDay,
  restoreDayAnchor,
  revealDay,
  type DayAnchor,
  type DayColumn,
} from './calendar-navigation.ts';

export default function useCalendarNavigation(
  ref: RefObject<HTMLDivElement | null>,
  week: string,
  day: string,
  compact: boolean,
  dayReveal = 0,
  ready = true,
  focusedCard?: RefObject<HTMLElement | null>,
  orderedLanes = true,
  personalWeek = false,
  onSwipe?: (date: string) => void,
) {
  const [viewportWidth, setViewportWidth] = useState(0);
  const previous = useRef<{
    key: string;
    columns: DayColumn[];
    rail: number;
    anchor?: DayAnchor;
    pendingReveal: boolean;
    left: number;
    width: number;
    max: number;
    orderedLanes: boolean;
    personalWeek: boolean;
  }>(undefined);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    let gesture: number | undefined;
    let scrollTimer: number | undefined;
    const needsScrollEnd = onSwipe && !('onscrollend' in element);
    const navigationKey = (date: string) =>
      `${week}:${date}:${compact}:${dayReveal}:${personalWeek}`;
    const key = navigationKey(day);
    const bodies = Array.from(
      element.querySelectorAll<HTMLElement>('[data-calendar-date]'),
    );
    const railElement = element.querySelector<HTMLElement>('.time-rail');
    function measure() {
      const viewport = element!.getBoundingClientRect();
      return bodies.map((body) => {
        const bounds = body.getBoundingClientRect();
        return {
          date: body.dataset.calendarDate!,
          left:
            bounds.left -
            viewport.left -
            element!.clientLeft +
            element!.scrollLeft,
          width: bounds.width,
        };
      });
    }
    function update() {
      const columns = measure();
      const rail = railElement?.getBoundingClientRect().width ?? 0;
      const width = element!.clientWidth;
      const max = Math.max(0, element!.scrollWidth - width);
      const old = previous.current;
      const switching = old && old.personalWeek !== personalWeek;
      const navigating = old?.key !== key;
      if (
        !navigating &&
        old.width === width &&
        old.max === max &&
        old.orderedLanes === orderedLanes &&
        !(old.pendingReveal && ready) &&
        columns.every((column, i) => column.width === old.columns[i]?.width)
      )
        return;
      const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      // Initial/date navigation can first measure narrow loading columns.
      // Consume its deferred reveal at the first published cohort, only once.
      const revealing = navigating || (old.pendingReveal && ready);
      let left = revealing
        ? revealDay(
            columns.find((c) => c.date === day),
            element!.scrollLeft,
            width,
            rail,
            max,
            compact,
          )
        : (restoreDayAnchor(columns, old.anchor, rail, max) ??
          element!.scrollLeft);
      const card = focusedCard?.current;
      if (
        !revealing &&
        old.orderedLanes !== orderedLanes &&
        card?.isConnected
      ) {
        // Preserve the keyed event when a presentation switch moves it inside
        // its date. Save the resulting date/offset for later resize callbacks.
        const box = card.getBoundingClientRect();
        const viewport = element!.getBoundingClientRect();
        const cardLeft = box.left - viewport.left + element!.scrollLeft;
        const cardRight = cardLeft + box.width;
        if (cardLeft < left + rail + 9) left = cardLeft - rail - 9;
        else if (cardRight > left + width - 9) left = cardRight - width + 9;
        left = Math.max(0, Math.min(left, max));
      }
      previous.current = {
        key,
        columns,
        rail,
        anchor: dayAnchor(columns, left, rail),
        pendingReveal: navigating ? !ready : old.pendingReveal && !ready,
        left,
        width,
        max,
        orderedLanes,
        personalWeek,
      };
      const far = !!onSwipe && Math.abs(element!.scrollLeft - left) > width;
      if (motion && (switching || (far && navigating && old && ready))) {
        // Don't sweep across several screens on a long jump.
        bodies
          .find((body) => body.dataset.calendarDate === day)
          ?.animate([{ opacity: 0.55 }, { opacity: 1 }], {
            duration: 180,
            easing: 'ease-out',
          });
      }
      setViewportWidth(width);
      if (Math.abs(element!.scrollLeft - left) > 0.5)
        element!.scrollTo({
          left,
          behavior:
            navigating && ready && old && !switching && !far && motion
              ? 'smooth'
              : 'auto',
        });
    }
    function captureAnchor() {
      const old = previous.current;
      if (!old) return;
      // ResizeObserver owns geometry. Don't force seven layout reads on
      // every scroll frame or replace a pre-refresh anchor with a new clamp.
      if (
        element!.clientWidth !== old.width ||
        element!.scrollWidth !== old.width + old.max
      )
        return;
      old.anchor = dayAnchor(old.columns, element!.scrollLeft, old.rail);
      if (needsScrollEnd && gesture !== undefined) {
        window.clearTimeout(scrollTimer);
        scrollTimer = window.setTimeout(settle, 150);
      }
      // While waiting, automatic navigation is instantaneous. A different
      // stable offset is a user-chosen anchor, not a deferred reveal request.
      if (Math.abs(element!.scrollLeft - old.left) > 0.5)
        old.pendingReveal = false;
    }
    function cancelPendingReveal() {
      if (previous.current) previous.current.pendingReveal = false;
      gesture ??= element!.scrollLeft;
    }
    function settle() {
      const start = gesture;
      gesture = undefined;
      const old = previous.current;
      if (
        !onSwipe ||
        !old ||
        start === undefined ||
        Math.abs(start - element!.scrollLeft) < 1
      )
        return;
      const date = leadingDay(
        old.columns,
        element!.scrollLeft,
        old.rail,
        old.width,
      );
      if (date && date !== day) {
        // A gesture has already revealed this date. Treat its settled offset
        // as authoritative, including the trailing lanes of a wide day.
        old.key = navigationKey(date);
        onSwipe(date);
      }
    }
    function keyboard(event: KeyboardEvent) {
      if (
        [
          'ArrowLeft',
          'ArrowRight',
          'Home',
          'End',
          'PageUp',
          'PageDown',
          ' ',
        ].includes(event.key)
      )
        cancelPendingReveal();
    }
    const observer = new ResizeObserver(update);
    observer.observe(element);
    bodies.forEach((body) => observer.observe(body));
    if (onSwipe) element.addEventListener('scrollend', settle);
    element.addEventListener('scroll', captureAnchor, { passive: true });
    element.addEventListener('wheel', cancelPendingReveal, { passive: true });
    element.addEventListener('pointerdown', cancelPendingReveal, {
      passive: true,
    });
    element.addEventListener('keydown', keyboard);
    update();
    return () => {
      observer.disconnect();
      window.clearTimeout(scrollTimer);
      element.removeEventListener('scrollend', settle);
      element.removeEventListener('scroll', captureAnchor);
      element.removeEventListener('wheel', cancelPendingReveal);
      element.removeEventListener('pointerdown', cancelPendingReveal);
      element.removeEventListener('keydown', keyboard);
    };
  }, [
    ref,
    week,
    day,
    compact,
    dayReveal,
    ready,
    focusedCard,
    orderedLanes,
    personalWeek,
    onSwipe,
  ]);
  return viewportWidth;
}
