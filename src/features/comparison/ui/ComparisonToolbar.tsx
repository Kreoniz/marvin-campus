import type { LaneAction } from '../model/use-week-lanes.ts';
import { supportsPersonalView } from '../../../lib/schedule-ref.ts';
import { type RefObject } from 'react';
import { Button } from 'unlikely-ui/button';
import type { ComparisonView } from '../model/use-comparison.ts';
import type {
  GroupSchedule,
  Subgroup,
  ScheduleKind,
} from '../../../lib/types.ts';
import type { GroupColors } from '../../../lib/colors.ts';
import GroupStrip from '../../groups/ui/GroupStrip.tsx';
import Icon from '../../../shared/ui/Icon.tsx';

interface Props {
  showAll?: boolean;
  personalToggle: boolean;
  laneAction: (key: string) => LaneAction | undefined;
  onToggleAll: () => void;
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
}
export default function ComparisonToolbar({
  showAll,
  personalToggle,
  laneAction,
  onToggleAll,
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
}: Props) {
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
  return (
    <div
      className="toolbar flex flex-wrap items-center justify-between gap-[15px] border-b border-[var(--u-line-soft)] px-2.5 py-1 min-[1100px]:flex-nowrap max-[1100px]:gap-3 compact:gap-0 compact:px-2 compact:py-0"
      data-personal-count={
        supportsPersonalView(view.groups) ? view.groups.length : undefined
      }
      inert={opening}
    >
      <div className="group-strip flex min-w-0 flex-[1_1_320px] items-center gap-1 min-[1100px]:flex-1 compact:w-full compact:basis-full [--group-scrollbar-size:8px] compact:[&_.add-group]:size-11 compact:[&_.add-group]:min-h-11 compact:[&_.add-group]:min-w-11 compact:[&_.add-group]:p-0 compact:[&_.add-group-label]:hidden">
        {opening ? (
          <div
            className="flex h-13 w-[249px] flex-[0_1_auto] items-center gap-[9px] overflow-hidden p-1 pb-[var(--group-scrollbar-size)] compact:h-13 compact:w-[220px] compact:p-0"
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
        <div className="flex shrink-0 items-center">
          {showAll !== undefined && (
            <Button
              variant="ghost"
              onClick={onToggleAll}
              className="week-compare ml-1 min-h-11 min-w-11 px-2 text-xs compact:px-0"
              aria-label={toggleAction}
              title={toggleAction}
            >
              <Icon name={showAll ? 'fold' : 'expand'} size={18} />
              <span className="compact:hidden">{toggleLabel}</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
