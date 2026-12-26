import { useEffect, useRef } from 'react';
import type { ComparisonLinks, ComparisonView } from './use-comparison.ts';
import type { ScheduleView } from '../ui/ScheduleViewPicker.tsx';

interface Location {
  screen: ScheduleView;
  focus?: string;
  top?: number;
  left?: number;
  key?: string;
}

function dayButton(date: string) {
  return document.querySelector<HTMLElement>(
    '[data-schedule-day="' + date + '"]',
  );
}

function mark(location: Location) {
  history.replaceState({ ...history.state, campusLocation: location }, '');
}

// Keep drill-downs in browser history. Only the explicit picker changes
// the preferred landing screen. A same-date drill-down still gets one Back.
export function useDayNavigation(
  view: ComparisonView,
  links: ComparisonLinks,
  screen: ScheduleView,
  show: (next: ScheduleView) => void,
) {
  const frame = useRef(0);
  useEffect(() => {
    function back(event: PopStateEvent) {
      const target: Location | undefined = event.state?.campusLocation;
      if (!target) return;
      const origin = target.focus
        ? dayButton(target.focus)?.getBoundingClientRect()
        : undefined;
      show(target.screen);
      place(target, origin);
    }
    window.addEventListener('popstate', back);
    return () => {
      window.removeEventListener('popstate', back);
      cancelAnimationFrame(frame.current);
    };
  }, [show]);
  function place(target: Location, origin?: DOMRect) {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (target.top !== undefined)
        window.scrollTo({ top: target.top, behavior: 'instant' });
      const strip = document.querySelector<HTMLElement>('.board-head-window');
      if (strip && target.left !== undefined) strip.scrollLeft = target.left;
      if (target.key) {
        const label = Array.from(
          strip?.querySelectorAll<HTMLElement>('[data-sort-key]') ?? [],
        ).find((el) => el.dataset.sortKey === target.key);
        const body = document.querySelector<HTMLElement>('.board-scroll');
        if (label && body) {
          if (!label.dataset.fixed)
            body.scrollLeft =
              label.offsetLeft - body.clientWidth / 2 + label.clientWidth / 2;
          label.querySelector('button')?.focus({ preventScroll: true });
          return;
        }
      }
      const button = target.focus && dayButton(target.focus);
      if (!button) return;
      button.focus({ preventScroll: true });
      if (!origin || matchMedia('(prefers-reduced-motion: reduce)').matches)
        return;
      const box = button.getBoundingClientRect();
      if (!box.width || !origin.width) return;
      button.animate(
        [
          {
            transform:
              'translate(' +
              (origin.x - box.x + (origin.width - box.width) / 2) +
              'px,' +
              (origin.y - box.y + (origin.height - box.height) / 2) +
              'px)',
            background: 'var(--u-selection)',
          },
          { transform: 'translate(0,0)' },
        ],
        { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' },
      );
    });
  }
  return {
    selectScreen: (value: ScheduleView) => {
      mark({ screen: value });
      show(value);
    },
    openDay: (date: string, key?: string) => {
      view.cancelInitialDate();
      const origin = dayButton(date)?.getBoundingClientRect();
      mark({
        screen,
        focus: origin ? date : view.day,
        top: window.scrollY,
        left: document.querySelector('.board-head-window')?.scrollLeft,
      });
      if (view.day === date) links.sync();
      else view.selectDate(date);
      const target: Location = { screen: 'day', focus: date, top: 0, key };
      mark(target);
      show('day');
      place(target, origin);
    },
  };
}
