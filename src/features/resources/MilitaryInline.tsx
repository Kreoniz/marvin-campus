import { useLayoutEffect, useRef, useState } from 'react';
import { compactVucLabel } from '../../lib/schedule-ref.ts';
import useMilitarySchedule from './use-military-schedule.ts';

export default function MilitaryInline({
  date,
  onVisibleEntriesChange,
}: {
  date: string;
  onVisibleEntriesChange?: (count: number) => void;
}) {
  const {
    ref,
    result,
    snapshot,
    lessons,
    covered,
    unresolved,
    times,
    catalogue,
    expired,
    missingPreferred,
  } = useMilitarySchedule(date);
  const body = useRef<HTMLSpanElement>(null);
  const entries = useRef<HTMLSpanElement>(null);
  const [capacity, setCapacity] = useState(0);
  const fitted = onVisibleEntriesChange !== undefined;
  const hasSnapshot = !!snapshot;
  const contentKey = fitted
    ? JSON.stringify(
        lessons.map((lesson) => [
          lesson.id,
          times(lesson),
          lesson.subject,
          lesson.room,
          lesson.teacher,
        ]),
      )
    : '';
  useLayoutEffect(() => {
    if (!onVisibleEntriesChange) return;
    const viewport = body.current;
    const list = entries.current;
    if (!viewport || !list) {
      onVisibleEntriesChange(0);
      return;
    }
    const measure = () => {
      if (!viewport.isConnected) return;
      const rows = Array.from(list.children) as HTMLElement[];
      const count =
        viewport.clientHeight > 0
          ? rows.filter(
              (row) =>
                row.offsetTop + row.offsetHeight <= viewport.clientHeight,
            ).length
          : 0;
      setCapacity(count);
      onVisibleEntriesChange(count);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(list);
    void document.fonts.ready.then(measure);
    return () => observer.disconnect();
  }, [contentKey, hasSnapshot, onVisibleEntriesChange]);
  if (!fitted && !ref && !catalogue.isError && !expired && !missingPreferred)
    return null;

  return (
    <span
      className={`military-inline mt-2 border-t border-u-line-soft pt-2 ${fitted ? 'relative z-[1] hidden min-h-0 flex-1 flex-col text-[10px] leading-[1.35] [@container(height>=240px)]:flex' : 'block text-xs leading-snug'}`}
    >
      <strong className="line-clamp-1 shrink-0 text-xs">
        {ref ? compactVucLabel(ref.label) : 'Расписание ВУЦ'}
      </strong>
      {!ref ? (
        <span className="mt-1 block">
          {catalogue.isError || expired
            ? 'Список ВУЦ недоступен · подробнее →'
            : missingPreferred
              ? 'Расписания нет в текущем наборе · подробнее →'
              : 'Выбрать в подробностях →'}
        </span>
      ) : result.isPending && !snapshot ? (
        <span className="mt-1 block">Загрузка…</span>
      ) : !snapshot ? (
        <span className="mt-1 block">Нет доступных данных · подробнее →</span>
      ) : (
        <>
          <span className="military-status mt-1 block shrink-0 opacity-80">
            {!covered || unresolved
              ? 'Документ · данные неполные'
              : !lessons.length
                ? 'По документу занятий нет'
                : 'По документу'}
            {result.error ? ' · сохранённые данные' : ''}
          </span>
          <span
            ref={body}
            className={
              fitted ? 'relative min-h-0 flex-1 overflow-hidden' : 'block'
            }
          >
            <span
              ref={entries}
              className={fitted ? 'absolute inset-x-0 top-0 block' : 'block'}
            >
              {lessons.map((lesson, index) => {
                const hidden = fitted && index >= capacity;
                return (
                  <span
                    className={`military-entry block border-l-2 border-u-line pl-1.5 ${fitted ? 'mt-2' : 'mt-1.5'}`}
                    key={lesson.id}
                    style={hidden ? { visibility: 'hidden' } : undefined}
                    aria-hidden={hidden || undefined}
                  >
                    <span className="block tabular-nums">{times(lesson)}</span>
                    <strong className={fitted ? 'line-clamp-2' : 'block'}>
                      {lesson.subject}
                    </strong>
                    {(lesson.room || lesson.teacher) && (
                      <span className={fitted ? 'line-clamp-2' : 'block'}>
                        {[lesson.room, lesson.teacher]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    )}
                  </span>
                );
              })}
            </span>
          </span>
          {fitted && (
            <span className="military-remainder block min-h-[14px] shrink-0">
              {lessons.length > capacity
                ? `Ещё ${lessons.length - capacity} · подробнее →`
                : ''}
            </span>
          )}
        </>
      )}
    </span>
  );
}
