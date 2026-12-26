import type { LaneAction } from '../../comparison/model/use-week-lanes.ts';
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useColumnOrder } from '../../schedule/model/use-column-order.ts';
import { reorderColumns } from '../../schedule/model/week-board.ts';
import { ScrollArea } from 'unlikely-ui/scroll-area';
import type {
  GroupSchedule,
  Selection,
  Subgroup,
  ScheduleKind,
} from '../../../lib/types.ts';
import {
  isGroup,
  scheduleKey,
  selectionKind,
  kindLabel,
  kindIcon,
} from '../../../lib/schedule-ref.ts';
import { scheduleLabels } from '../../../lib/selection-labels.ts';
import { mergeSubgroups, selectionLabel } from '../../../lib/subgroups.ts';
import { comparisonIssue } from '../../../lib/domain.ts';
import { chipColor, type GroupColors } from '../../../lib/colors.ts';
import SubgroupPicker from './SubgroupPicker.tsx';
import ScheduleMenu from './ScheduleMenu.tsx';
import Icon from '../../../shared/ui/Icon.tsx';
import AutoHideScrollArea from '../../../shared/ui/AutoHideScrollArea.tsx';

interface Props {
  groups: Selection[];
  day?: string;
  laneAction: (key: string) => LaneAction | undefined;
  hiddenKinds?: ScheduleKind[];
  schedules: GroupSchedule[];
  subgroupCatalog: Record<number, Subgroup[]>;
  colors: GroupColors;
  personalGroup: string;
  companionKey?: string;
  onCompare?: (key: string) => void;
  onPersonalGroup: (id: string) => void;
  onSubgroup: (id: string, value?: number) => void;
  onReorder: (groups: Selection[]) => void;
  onOrder: (id: string) => void;
  onReveal?: (key: string) => HTMLElement | void;
  spotlightIds: string[];
  onSpotlight: (id: string) => void;
  onRemove: (key: string) => void;
  onClearSpotlights: () => void;
  hasSpotlights: boolean;
  onEmpty: () => void;
}
const chipStyle = (color: number) =>
  ({ '--chip': chipColor(color) }) as CSSProperties;
const chipClassName =
  'group-chip flex h-11 shrink-0 rounded-[var(--u-radius)] text-u-ink';
const chipWidth = (selection: Selection) =>
  selectionKind(selection) === 'lecturer' || isGroup(selection)
    ? 'w-24 min-w-24'
    : 'w-max min-w-22 max-w-48';

export default function GroupStrip(props: Props) {
  const {
    groups,
    day,
    hiddenKinds = [],
    laneAction,
    schedules,
    subgroupCatalog,
    colors,
    onSubgroup,
    onReorder,
    personalGroup,
    onPersonalGroup,
    companionKey,
    onCompare,
    onOrder,
    onReveal,
    spotlightIds,
    onSpotlight,
    onRemove,
    onClearSpotlights,
    hasSpotlights,
    onEmpty,
  } = props;
  const label = scheduleLabels(schedules);
  const scroller = useRef<HTMLDivElement>(null);

  const hidden = groups.filter(
    (group) => laneAction(scheduleKey(group))?.hidden,
  );
  const visible = hidden.length
    ? groups.filter((group) => !hidden.includes(group))
    : groups;
  const drag = useColumnOrder((ids, from, to) => {
    const next = reorderColumns(groups, ids, from, to);
    if (next) onReorder(next.groups);
  });
  const [announcement, setAnnouncement] = useState('');
  const shown = [...visible, ...hidden];
  const positions = useRef(new Map<string, number>());
  const order = shown.map(scheduleKey).join(',');
  useLayoutEffect(() => {
    const next = new Map<string, number>();
    const animate = !window.matchMedia('(prefers-reduced-motion: reduce)')
      .matches;
    for (const chip of scroller.current?.querySelectorAll<HTMLElement>(
      '[data-group-id]',
    ) ?? []) {
      const id = chip.dataset.groupId!;
      const left = chip.offsetLeft;
      const previous = positions.current.get(id);
      next.set(id, left);
      if (animate && previous !== undefined && previous !== left) {
        chip.animate(
          [
            { transform: 'translateX(' + (previous - left) + 'px)' },
            { transform: 'none' },
          ],
          { duration: 260, easing: 'cubic-bezier(.2,.7,.2,1)' },
        );
      }
    }
    positions.current = next;
  }, [order]);
  function focus(id: string, reveal = false) {
    requestAnimationFrame(() => {
      Array.from(
        scroller.current?.querySelectorAll<HTMLButtonElement>(
          `[data-drag-id="${id}"]`,
        ) ?? [],
      )
        .find((button) => button.offsetParent !== null)
        ?.focus({ preventScroll: !reveal });
    });
  }
  function remove(group: Selection) {
    const index = groups.findIndex(
      (item) => scheduleKey(item) === scheduleKey(group),
    );
    const next = groups[index + 1] ?? groups[index - 1];
    onRemove(scheduleKey(group));
    setAnnouncement(`${label(group)} убрано из сравнения.`);
    if (next) focus(scheduleKey(next), true);
    else requestAnimationFrame(onEmpty);
  }
  function renderChip(group: Selection) {
    const loaded = schedules.find(
      (s) => scheduleKey(s.selection) === scheduleKey(group),
    );
    const issue =
      loaded && (!loaded.loading || loaded.snapshot)
        ? comparisonIssue(loaded, day)
        : undefined;
    const issueText =
      issue === 'subgroup'
        ? `Не удалось определить подгруппу ${group.subgroupNumber}. Расписание исключено из расчёта.`
        : issue === 'coverage'
          ? 'Нет подтверждённых данных документа на этот день. Расписание исключено из расчёта.'
          : issue
            ? selectionKind(group) === 'auditorium'
              ? 'Данные аудитории недоступны.'
              : 'Расписание недоступно. Расписание исключено из расчёта.'
            : '';
    const lane = laneAction(scheduleKey(group));
    const cardsHidden = hiddenKinds.includes(selectionKind(group));
    const subgroups = mergeSubgroups(
      isGroup(group) ? (subgroupCatalog[group.id] ?? []) : [],
      loaded?.snapshot?.data.subgroups ?? [],
    );
    return (
      <div
        className={`${chipClassName} ${chipWidth(group)} ${!isGroup(group) && ['lecturer', 'auditorium'].includes(selectionKind(group)) ? `resource-card resource-chip resource-${selectionKind(group)}` : ''} overflow-hidden ${issue && selectionKind(group) !== 'vuc' ? 'outline-2 -outline-offset-2 outline-(--u-danger)' : ''}`}
        key={scheduleKey(group)}
        data-sort-key={lane?.hidden ? undefined : scheduleKey(group)}
        data-spotlight={
          spotlightIds.includes(scheduleKey(group)) ? '' : undefined
        }
        data-group-id={scheduleKey(group)}
        data-drag-label={label(group)}
        data-comparison-excluded={issue || undefined}
        data-kind={selectionKind(group)}
        data-hidden-kind={cardsHidden || lane?.hidden ? '' : undefined}
        data-week-hidden={lane?.hidden ? '' : undefined}
        data-week-toggle={lane ? '' : undefined}
        title={issueText || undefined}
        style={chipStyle(colors[scheduleKey(group)] ?? 0)}
      >
        {visible.length > 1 && !lane?.hidden && (
          <button
            type="button"
            className="flex h-11 w-6 shrink-0 touch-none cursor-grab items-center justify-center"
            data-grip=""
            data-drag-id={scheduleKey(group)}
            aria-label={'Переместить ' + label(group)}
            aria-describedby="group-drag-help"
            onClick={() => onOrder(scheduleKey(group))}
          >
            <Icon name="order" size={14} />
          </button>
        )}
        {lane && (
          <button
            type="button"
            disabled={!lane.toggleHidden}
            aria-label={
              (lane.hidden ? 'Показать на неделе ' : 'Скрыть на неделе ') +
              label(group)
            }
            title={
              lane.hidden
                ? 'Вернуть в сетку'
                : 'Скрыть в сетке, оставить в сравнении'
            }
            className="relative grid h-11 w-8 shrink-0 cursor-pointer place-items-center border-r border-current/10 bg-transparent text-inherit hover:bg-black/10 focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-default disabled:opacity-40"
            onClick={lane.toggleHidden}
          >
            <Icon name={lane.hidden ? 'hidden' : 'visible'} size={15} />
          </button>
        )}
        {isGroup(group) ? (
          <SubgroupPicker
            lane={lane}
            personal={personalGroup === scheduleKey(group)}
            comparing={companionKey === scheduleKey(group)}
            onCompare={
              onCompare && personalGroup !== scheduleKey(group)
                ? () => onCompare(scheduleKey(group))
                : undefined
            }
            onPersonal={() => onPersonalGroup(scheduleKey(group))}
            spotlight={spotlightIds.includes(scheduleKey(group))}
            onSpotlight={
              groups.length > 1
                ? () => onSpotlight(scheduleKey(group))
                : undefined
            }
            onManage={() => onOrder(scheduleKey(group))}
            onReveal={onReveal ? () => onReveal(scheduleKey(group)) : undefined}
            onRemove={() => remove(group)}
            onClearSpotlights={onClearSpotlights}
            hasSpotlights={hasSpotlights}
            color={chipColor(colors[scheduleKey(group)] ?? 0)}
            status={issueText}
            cardsHidden={cardsHidden}
            groupKey={scheduleKey(group)}
            label={group.label}
            subgroups={subgroups}
            value={group.subgroup}
            subgroupNumber={group.subgroupNumber}
            describedBy={`group-drag-help${issue ? ` group-issue-${scheduleKey(group)}` : ''}`}
            onChange={(value) => onSubgroup(scheduleKey(group), value)}
          />
        ) : (
          <ScheduleMenu
            lane={lane}
            label={label(group)}
            spotlight={spotlightIds.includes(scheduleKey(group))}
            onSpotlight={
              groups.length > 1
                ? () => onSpotlight(scheduleKey(group))
                : undefined
            }
            onManage={() => onOrder(scheduleKey(group))}
            onReveal={onReveal ? () => onReveal(scheduleKey(group)) : undefined}
            onRemove={() => remove(group)}
            onClearSpotlights={onClearSpotlights}
            hasSpotlights={hasSpotlights}
            color={chipColor(colors[scheduleKey(group)] ?? 0)}
            resourceKind={
              selectionKind(group) === 'lecturer'
                ? 'lecturer'
                : selectionKind(group) === 'auditorium'
                  ? 'auditorium'
                  : undefined
            }
            status={issueText}
            trigger={
              <button
                type="button"
                className="flex min-h-11 min-w-0 flex-auto cursor-pointer items-center justify-center gap-1 border-0 bg-transparent px-2 text-inherit focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current"
                data-drag-id={scheduleKey(group)}
                aria-describedby={`group-drag-help${issue ? ` group-issue-${scheduleKey(group)}` : ''}`}

                title={`${kindLabel(selectionKind(group))}: ${label(group)}`}
                aria-label={`Меню расписания ${label(group)}`}
              >
                {selectionKind(group) === 'lecturer' ? (
                  <span className="flex min-w-0 flex-col items-center">
                    <strong className="max-w-full truncate text-xs leading-4">
                      {selectionLabel(group)}
                    </strong>
                    <span className="inline-flex items-center gap-0.5 text-[11px]">
                      <Icon name="teacher" size={12} />
                      Преп.{cardsHidden && <Icon name="hidden" size={11} />}
                      <Icon name="down" size={10} />
                    </span>
                  </span>
                ) : (
                  <>
                    {selectionKind(group) !== 'vuc' && (
                      <span
                        className="shrink-0"
                        title={kindLabel(selectionKind(group))}
                      >
                        <Icon name={kindIcon(selectionKind(group))} size={14} />
                      </span>
                    )}
                    <strong className="resource-name block min-w-0 text-left text-xs leading-4 font-semibold whitespace-normal wrap-anywhere">
                      {selectionLabel(group)}
                      {label(group) !== selectionLabel(group) && (
                        <span className="block max-w-40 truncate text-[10px] leading-3 font-normal">
                          {label(group).slice(selectionLabel(group).length + 3)}
                        </span>
                      )}
                    </strong>
                    {cardsHidden && <Icon name="hidden" size={11} />}
                    <Icon name="down" size={10} />
                  </>
                )}
              </button>
            }
          />
        )}
        {cardsHidden && <span className="sr-only">Карточки скрыты.</span>}
        {issue && (
          <span id={`group-issue-${scheduleKey(group)}`} className="sr-only">
            {issueText}
          </span>
        )}
      </div>
    );
  }
  return (
    <>
      <AutoHideScrollArea
        className="group-selection-scroll group/groups h-13 min-w-0 compact:flex-1 [--u-scroll-area-size:8px]"

        role="group"
        aria-label="Выбранные расписания"
      >
        <ScrollArea.Viewport
          ref={scroller}
          {...drag.handlers}
          data-strip=""
          className="group-controls relative pb-1"
          role="region"
          aria-label="Прокрутка выбранных расписаний"
        >
          <ScrollArea.Content className="flex h-full w-max min-w-full items-center gap-1.5 p-0.5 [&>*]:shrink-0 compact:gap-1 compact:p-0">
            {shown.map((group) => renderChip(group))}
          </ScrollArea.Content>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar orientation="horizontal" />
      </AutoHideScrollArea>
      <span id="group-drag-help" className="sr-only">
        Перетащи расписание мышью. С клавиатуры: Alt и стрелки влево или вправо.
        Кнопки перемещения доступны в меню «Управлять выбранными».
      </span>
      <span className="sr-only" aria-live="polite">
        {drag.announcement} {announcement}
      </span>
    </>
  );
}
