import { useLayoutEffect, useRef } from 'react';
import { formatDay, validDate } from '../../lib/dates.ts';
import type { GroupSchedule } from '../../lib/types.ts';
import type { ComparisonView } from '../comparison/model/use-comparison.ts';
import MobileDayNav from '../comparison/ui/MobileDayNav.tsx';
import useVucCatalogue from './use-vuc-catalogue.ts';

export default function VucDayNav({
  view,
  row,
  onToday,
}: {
  view: ComparisonView;
  row?: GroupSchedule;
  onToday: () => void;
}) {
  const { entries } = useVucCatalogue();
  const platoon = view.groups[0];
  const catalog = entries.find((item) => item.id === platoon.id);
  const known =
    catalog?.coveredDates ??
    (platoon.kind === 'vuc' ? platoon.coveredDates : undefined) ??
    [];
  const days = [
    ...new Set([
      ...known,
      ...(row?.snapshot?.data.coveredDates ?? []),
      ...(row?.snapshot?.data.unresolvedDates ?? []),
      view.day,
    ]),
  ]
    .filter(validDate)
    .sort();
  const track = useRef<HTMLDivElement>(null);
  const index = days.indexOf(view.day);
  useLayoutEffect(() => {
    const root = track.current;
    const selected = root?.children[index] as HTMLElement | undefined;
    if (root && selected)
      root.scrollLeft =
        selected.offsetLeft - (root.clientWidth - selected.offsetWidth) / 2;
  }, [index, days.length]);
  if (!known.length)
    return (
      <MobileDayNav view={view} vucOnly opening={false} onToday={onToday} />
    );
  return (
    <nav className="border-b border-u-line-soft px-3 py-2" aria-label="Дни ВУЦ">
      <div className="flex items-center justify-between">
        <strong className="text-sm first-letter:uppercase">
          {formatDay(view.day, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}
        </strong>
        <a
          href="/"
          className="inline-flex min-h-9 items-center text-xs underline underline-offset-4"
        >
          Все расписания
        </a>
      </div>
      <div className="relative flex gap-1 overflow-x-auto" ref={track}>
        {days.map((date) => (
          <button
            type="button"
            className="min-h-11 shrink-0 cursor-pointer rounded-u-control border-0 bg-transparent px-3 text-sm text-u-ink hover:bg-u-well aria-[current=date]:bg-u-selection aria-[current=date]:font-bold aria-[current=date]:text-u-selection-ink"
            key={date}
            aria-current={date === view.day ? 'date' : undefined}
            onClick={() => view.selectDate(date)}
          >
            {formatDay(date, { day: 'numeric', month: 'short' })}
          </button>
        ))}
      </div>
    </nav>
  );
}
