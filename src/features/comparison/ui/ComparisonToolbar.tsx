import type { LaneAction } from '../model/use-week-lanes.ts';
import { supportsPersonalView } from '../../../lib/schedule-ref.ts';
import { useState, type RefObject } from 'react';
import { Button } from 'unlikely-ui/button';
import { Popover } from 'unlikely-ui/popover';
import type { ComparisonView } from '../model/use-comparison.ts';
import type {
  GroupSchedule,
  Subgroup,
  ScheduleKind,
} from '../../../lib/types.ts';
import type { GroupColors } from '../../../lib/colors.ts';
import { addDays, omskToday, weekLabel } from '../../../lib/dates.ts';
import GroupStrip from '../../groups/ui/GroupStrip.tsx';
import { GroupPickerTrigger } from '../../groups/ui/GroupPicker.tsx';
import IconButton from '../../../shared/ui/IconButton.tsx';
import Icon from '../../../shared/ui/Icon.tsx';
import DatePicker from './LazyDatePicker.tsx';

interface Props {
  showAll?: boolean;
  personalToggle: boolean;
  laneAction: (key: string) => LaneAction | undefined;
  onToggleAll: () => void;
  singlePlatoon?: boolean;
  view: ComparisonView;
  schedules: GroupSchedule[];
  hiddenKinds?: ScheduleKind[];
  subgroupCatalog: Record<number, Subgroup[]>;
  colors: GroupColors;
  opening: boolean;
  personalGroup: string;
  companionKey?: string;
  onCompare?: (key: string) => void;
  onPersonalGroup: (id: string) => void;
  onOrder: (id: string) => void;
  onReveal?: (key: string) => HTMLElement | void;
  spotlightIds: string[];
  onSpotlight: (id: string) => void;
  onRemove: (key: string) => void;
  onClearSpotlights: () => void;
  hasSpotlights: boolean;
  addGroupRef: RefObject<HTMLButtonElement | null>;
  onGroups: () => void;
  onToday: () => void;
}
export default function ComparisonToolbar({
  showAll,
  personalToggle,
  laneAction,
  onToggleAll,
  singlePlatoon,
  view,
  schedules,
  hiddenKinds = [],
  subgroupCatalog,
  colors,
  opening,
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
  addGroupRef,
  onGroups,
  onToday,
}: Props) {
  const [weekOpen, setWeekOpen] = useState(false);
  const toggleLabel = showAll
    ? personalToggle
      ? 'Свернуть остальные'
      : 'Свернуть'
    : schedules.length === 2
      ? 'Оба расписания'
      : 'Все расписания';
  const toggleAction =
    showAll && !personalToggle
      ? 'Свернуть остальные расписания в полоски'
      : `Показать ${showAll ? 'мою группу и полоски' : toggleLabel.toLowerCase()}`;
  function selectDate(value: string) {
    if (value === omskToday()) onToday();
    else view.selectDate(value);
    setWeekOpen(false);
  }
  return (
    <div
      className="toolbar flex flex-wrap items-center justify-between gap-[15px] border-b border-[var(--u-line-soft)] p-3.5 min-[1100px]:flex-nowrap max-[1100px]:gap-3 compact:gap-0 compact:px-2 compact:py-1"
      data-personal-count={
        supportsPersonalView(view.groups) ? view.groups.length : undefined
      }
      inert={opening}
    >
      <div className="group-strip flex min-w-0 flex-[1_1_320px] items-center gap-1 min-[1100px]:flex-1 compact:w-full compact:basis-full [--group-scrollbar-size:8px] compact:[&_.add-group]:size-11 compact:[&_.add-group]:min-h-11 compact:[&_.add-group]:min-w-11 compact:[&_.add-group]:p-0 compact:[&_.add-group-label]:hidden">
        {opening ? (
          <div
            className="flex h-14 w-[249px] flex-[0_1_auto] items-center gap-[9px] overflow-hidden p-1 pb-[var(--group-scrollbar-size)] compact:h-14 compact:w-[220px] compact:p-0"
            aria-hidden="true"
          >
            <span className="h-11 w-[116px] shrink-0 animate-pulse rounded-u-control bg-[var(--u-well)] motion-reduce:animate-none compact:h-11 compact:w-[104px]" />
            <span className="h-11 w-[116px] shrink-0 animate-pulse rounded-u-control bg-[var(--u-well)] motion-reduce:animate-none compact:h-11 compact:w-[104px]" />
          </div>
        ) : (
          <GroupStrip
            laneAction={laneAction}
            groups={view.groups}
            day={view.day}
            hiddenKinds={hiddenKinds}
            schedules={schedules}
            subgroupCatalog={subgroupCatalog}
            colors={colors}
            personalGroup={personalGroup}
            companionKey={companionKey}
            onCompare={onCompare}
            onPersonalGroup={onPersonalGroup}
            onSubgroup={view.subgroup}
            onReorder={view.reorder}
            onOrder={onOrder}
            onReveal={onReveal}
            spotlightIds={spotlightIds}
            onSpotlight={onSpotlight}
            onRemove={onRemove}
            onClearSpotlights={onClearSpotlights}
            hasSpotlights={hasSpotlights}
            onEmpty={() => addGroupRef.current?.click()}
          />
        )}
        <div className="flex shrink-0 items-center pb-2">
          <GroupPickerTrigger buttonRef={addGroupRef} onClick={onGroups} />
          {showAll !== undefined && (
            <Button
              variant="ghost"
              onClick={onToggleAll}
              className="week-compare ml-1 min-h-11 min-w-11 px-2 text-xs compact:px-0"
              aria-label={toggleAction}
              title={toggleAction}
            >
              <Icon
                name={showAll ? (personalToggle ? 'week' : 'fold') : 'expand'}
                size={17}
              />
              <span className="compact:hidden">{toggleLabel}</span>
            </Button>
          )}
        </div>
      </div>
      <div
        hidden={singlePlatoon}
        className="[&[hidden]]:hidden flex flex-wrap items-center gap-[11px] min-[1100px]:shrink-0 max-[1100px]:w-full max-[1100px]:justify-between compact:hidden"
      >
        <div className="flex items-center gap-px" data-schedule-week>
          <Button
            variant="ghost"
            className="today-button min-h-11 px-2 text-xs underline underline-offset-[3px]"
            onClick={onToday}
          >
            Сегодня
          </Button>
          <IconButton
            label="Предыдущая неделя"
            name="left"
            onClick={() => view.selectWeek(addDays(view.week, -7))}
          />
          <Popover.Root open={weekOpen} onOpenChange={setWeekOpen}>
            <Popover.Trigger
              render={
                <Button
                  variant="secondary"
                  className="week-button w-[218px] [&>.u-button-label]:grid [&>.u-button-label]:w-full [&>.u-button-label]:min-w-0 [&>.u-button-label]:grid-cols-[20px_minmax(0,1fr)_20px] [&>.u-button-label]:gap-2.5 [&>.u-button-label>span]:min-w-0 [&>.u-button-label>span]:whitespace-normal [&>.u-button-label>span]:leading-[1.15] [&>.u-button-label>span]:text-center"
                  aria-label={`Выбрать дату. ${weekLabel(view.week)}`}
                />
              }
            >
              <Icon name="calendar" />
              <span>
                {opening ? (
                  <span
                    className="inline-block h-3.5 w-32 animate-pulse rounded-u-control bg-[var(--u-well)] align-middle motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : (
                  weekLabel(view.week)
                )}
              </span>
              <Icon name="down" size={16} />
            </Popover.Trigger>
            <Popover.Content
              aria-label="Выбор даты расписания"
              className="week-popover w-[min(340px,calc(100vw-24px))] p-3"
              positionerProps={{ sideOffset: 8 }}
            >
              <DatePicker day={view.day} onSelect={selectDate} />
            </Popover.Content>
          </Popover.Root>
          <IconButton
            label="Следующая неделя"
            name="right"
            onClick={() => view.selectWeek(addDays(view.week, 7))}
          />
        </div>
      </div>
    </div>
  );
}
