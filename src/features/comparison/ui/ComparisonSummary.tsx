import Meeting from './Meeting.tsx';
import type { GroupColors } from '../../../lib/colors.ts';
import { Fragment, useState } from 'react';
import { Card } from 'unlikely-ui/card';
import { Skeleton } from 'unlikely-ui/skeleton';
import type {
  DayResult,
  GroupSchedule,
  Mode,
  ScheduleKind,
} from '../../../lib/types.ts';
import { timeLabel } from '../../../lib/dates.ts';
import {
  compareDay,
  comparisonScope,
  lessonsFor,
} from '../../../lib/domain.ts';
import {
  participates,
  scheduleKey,
  selectionKind,
} from '../../../lib/schedule-ref.ts';
import { scheduleLabels } from '../../../lib/selection-labels.ts';

interface Props {
  schedules: GroupSchedule[];
  hiddenKinds?: ScheduleKind[];
  day: string;
  loading: boolean;
  mode: Mode;
  placeholder?: boolean;
  inline?: boolean;
  listResult?: DayResult;
  mine?: GroupSchedule;
  beside: boolean;
  colors: GroupColors;
}

export default function ComparisonSummary({
  schedules,
  hiddenKinds = [],
  day,
  loading,
  mode,
  placeholder = false,
  inline = false,
  listResult,
  mine,
  beside,
  colors,
}: Props) {
  const [open, setOpen] = useState(false);
  const label = scheduleLabels(schedules);
  const { included, excluded, overlays } = comparisonScope(schedules, day);
  const eligible = schedules.filter((row) => participates(row.selection));
  if (eligible.length < 2 && !excluded.length) return null;
  const comparing = included.length >= 2;
  const saved = included.some(
    (row) => row.snapshot && (row.snapshot.stale || row.error),
  );
  const pending =
    (loading || placeholder) && !schedules.some((row) => row.snapshot);
  const teachers = schedules.some(
    (row) => selectionKind(row.selection) === 'lecturer',
  );
  const withoutOnsite = included.filter(
    (row) =>
      !lessonsFor(row).some((lesson) => lesson.date === day && !lesson.remote),
  );
  const explanation = withoutOnsite.length
    ? `Нет очных занятий: ${withoutOnsite.map((row) => label(row.selection)).join(', ')}.`
    : 'Время присутствия выбранных участников не пересекается.';
  const result = listResult ?? compareDay(schedules, day);
  const meeting = mine && (
    <Meeting
      key={scheduleKey(mine.selection)}
      mine={mine}
      schedules={schedules}
      all={result}
      day={day}
      colors={colors}
    />
  );
  const times = (ranges: typeof result.presence) =>
    ranges.map(({ start, end }, index) => (
      <Fragment key={`${start}:${end}`}>
        {index > 0 && ', '}
        <span className="whitespace-nowrap">
          <time>{timeLabel(start)}</time>–<time>{timeLabel(end)}</time>
        </span>
      </Fragment>
    ));
  return (
    <Card.Root
      className={`compact-summary rounded-none border-0 bg-transparent px-3 py-2 text-u-ink ${beside ? 'min-[960px]:border-l min-[960px]:border-u-line-soft' : ''}`}
      role="complementary"
      aria-label="Результат сравнения"
      aria-busy={pending}
    >
      {pending ? (
        <Skeleton className="h-8 w-full" />
      ) : (
        <>
          {excluded.length > 0 && (
            <span className="mb-1 block text-xs font-semibold text-u-warning">
              Частично · {included.length} из {eligible.length}
            </span>
          )}
          {!comparing ? (
            <p className="m-0 text-sm font-semibold">
              {excluded.some((row) => row.loading)
                ? 'Загружаем остальные расписания…'
                : 'Общий результат недоступен'}
            </p>
          ) : inline ? null : !result.presence.length ? (
            <p className="m-0 text-sm font-semibold">
              Нет общего времени в вузе
            </p>
          ) : (
            <div className="grid gap-1 text-sm">
              {(mode === 'free'
                ? (['free', 'presence'] as const)
                : (['presence', 'free'] as const)
              ).map((layer) => (
                <p className="result-time m-0 leading-relaxed" key={layer}>
                  <span className="text-u-muted">
                    {layer === 'free' ? 'Общие окна' : 'В вузе'}:{' '}
                  </span>
                  <strong className="font-semibold tabular-nums">
                    {result[layer].length ? times(result[layer]) : 'нет'}
                  </strong>
                </p>
              ))}
            </div>
          )}
          {mine &&
            (beside ? (
              <>
                <h3 className="mt-0 mb-3 text-sm">
                  С кем пересекаюсь · {label(mine.selection)}
                </h3>
                {meeting}
              </>
            ) : (
              <details
                className="meeting mt-1 max-w-[680px]"
                onToggle={(event) => setOpen(event.currentTarget.open)}
              >
                <summary className="min-h-11 cursor-pointer rounded-sm py-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-u-ink">
                  С кем пересекаюсь
                </summary>
                {open && meeting}
              </details>
            ))}
          <details className="comparison-scope mt-1 text-xs leading-relaxed">
            <summary className="min-h-8 cursor-pointer rounded-sm py-1.5 text-u-muted focus-visible:outline-2 focus-visible:outline-u-ink">
              {saved
                ? 'Сохранённые данные · подробнее'
                : mine
                  ? 'Состав общего сравнения'
                  : 'Состав и пояснения'}
            </summary>
            <div className="space-y-1 pb-1 [&>p]:m-0">
              {included.length > 0 && (
                <p>
                  Учтены:{' '}
                  {included.map((row) => label(row.selection)).join(', ')}.
                </p>
              )}
              {excluded.length > 0 && (
                <p>
                  Не учтены:{' '}
                  {excluded.map((row) => label(row.selection)).join(', ')}.
                </p>
              )}
              {overlays.length > 0 && (
                <p>
                  Аудитории показывают занятость и не участвуют в расчёте:{' '}
                  {overlays.map((row) => label(row.selection)).join(', ')}.
                </p>
              )}
              {teachers && (
                <p>Для преподавателей учтены только учебные занятия.</p>
              )}
              {hiddenKinds.length > 0 && (
                <p>Скрытие карточек не меняет состав расчёта.</p>
              )}
              {comparing && !result.presence.length && (
                <p className="presence-reason">{explanation}</p>
              )}
              {saved && (
                <p className="saved-qualification">По сохранённым данным.</p>
              )}
            </div>
          </details>
        </>
      )}
    </Card.Root>
  );
}
