import type { LaneAction } from '../../comparison/model/use-week-lanes.ts';
import { RadioGroup } from 'unlikely-ui/radio-group';
import type { KeyboardEventHandler, ReactElement } from 'react';
import type { Subgroup } from '../../../lib/types.ts';
import { publicSubgroup } from '../../../lib/subgroups.ts';
import Icon from '../../../shared/ui/Icon.tsx';
import ScheduleMenu, { type ColumnActions } from './ScheduleMenu.tsx';

interface Props {
  trigger?: ReactElement;
  column?: ColumnActions;
  groupKey: string;
  label: string;
  subgroups: Subgroup[];
  value?: number;
  subgroupNumber?: number;
  describedBy?: string;
  lane?: LaneAction;
  cardsHidden?: boolean;
  onKeyDown?: KeyboardEventHandler<HTMLButtonElement>;
  onChange: (value?: number) => void;
  personal?: boolean;
  onPersonal?: () => void;
  comparing?: boolean;
  onCompare?: () => void;
  spotlight?: boolean;
  onSpotlight?: () => void;
  onManage?: () => void;
  onReveal?: () => HTMLElement | void;
  onRemove?: () => void;
  onClearSpotlights?: () => void;
  hasSpotlights?: boolean;
  color?: string;
  status?: string;
}

export default function SubgroupPicker({
  trigger,
  column,
  groupKey,
  label,
  subgroups,
  value,
  subgroupNumber,
  describedBy,
  cardsHidden = false,
  lane,
  onKeyDown,
  onChange,
  personal,
  onPersonal,
  comparing,
  onCompare,
  spotlight,
  onSpotlight,
  onManage,
  onReveal,
  onRemove,
  onClearSpotlights,
  hasSpotlights,
  color,
  status,
}: Props) {
  const current = subgroups.find((subgroup) => subgroup.id === value);
  const number = subgroupNumber ?? (current && publicSubgroup(current.label));
  const currentLabel = value
    ? (current?.label ??
      (number ? `${label}/${number}` : 'Выбранная подгруппа'))
    : number
      ? `${label}/${number}`
      : 'Вся группа';
  const items = [
    { value: 'all', label: 'Вся группа' },
    ...(!value && subgroupNumber
      ? [{ value: 'pending', label: currentLabel }]
      : []),
    ...(value && !current
      ? [{ value: String(value), label: currentLabel }]
      : []),
    ...subgroups.map((subgroup) => ({
      value: String(subgroup.id),
      label: subgroup.label,
    })),
  ];
  const selected = value ? String(value) : subgroupNumber ? 'pending' : 'all';
  const caption = number ? `Подгр. ${number}` : value ? 'Подгр.' : 'Все';
  return (
    <ScheduleMenu
      column={column}
      lane={lane}
      label={label}
      personal={personal}
      onPersonal={onPersonal}
      comparing={comparing}
      onCompare={onCompare}
      spotlight={spotlight}
      onSpotlight={onSpotlight}
      onManage={onManage}
      onReveal={onReveal}
      onRemove={onRemove}
      onClearSpotlights={onClearSpotlights}
      hasSpotlights={hasSpotlights}
      color={color}
      status={status}
      trigger={
        trigger ?? (
          <button
            type="button"
            className="subgroup-trigger relative flex h-11 min-h-11 min-w-16 flex-1 cursor-pointer items-center rounded-[inherit] border-0 bg-transparent px-2 text-inherit focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current"
            aria-label={`Подгруппа ${label}: ${currentLabel}${personal ? ' · Моя группа' : ''}`}
            data-drag-id={groupKey}
            aria-describedby={describedBy}
            onKeyDown={onKeyDown}
            title={currentLabel}
          >
            <span className="flex w-full min-w-0 flex-col items-center gap-0.5 leading-[1.2]">
              <strong className="max-w-full truncate text-[13px]">
                {label}
              </strong>
              <span className="subgroup-caption inline-flex shrink-0 items-center gap-0.5 text-[11px] whitespace-nowrap">
                {personal ? `Моя · ${number ?? caption}` : caption}
                <Icon name="down" size={10} />
                {cardsHidden && (
                  <span title="Карточки скрыты">
                    <Icon name="hidden" size={11} />
                  </span>
                )}
              </span>
            </span>
          </button>
        )
      }
    >
      {items.length > 1 && (
        <RadioGroup.Root
          variant="segmented"
          className="mb-1 flex w-full flex-wrap gap-0.5 border-0 bg-u-canvas p-0.5"
          aria-label={`Подгруппа ${label}`}
          value={selected}
          onValueChange={(next) => {
            if (next !== 'pending')
              onChange(next === 'all' ? undefined : Number(next));
          }}
        >
          {items.map((item) => {
            const n = publicSubgroup(item.label);
            const short =
              n && item.label === `${label}/${n}` && item.value !== 'pending';
            return (
              <RadioGroup.Item
                key={item.value}
                value={item.value}
                disabled={item.value === 'pending'}
                aria-label={item.label}
                title={short ? item.label : undefined}
                className="min-h-11 min-w-0 flex-[1_1_auto] justify-center px-2 text-[13px] wrap-anywhere whitespace-normal"
              >
                {short ? `Подгр. ${n}` : item.label}
              </RadioGroup.Item>
            );
          })}
        </RadioGroup.Root>
      )}
    </ScheduleMenu>
  );
}
