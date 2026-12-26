import { useId } from 'react';

import type { ScheduleView } from '../../../lib/view-preference.ts';
export type { ScheduleView } from '../../../lib/view-preference.ts';
const items = [
  { value: 'week', label: 'Неделя', short: 'Неделя' },
  { value: 'day', label: 'День', short: 'День' },
  { value: 'list', label: 'Список дня', short: 'Список' },
  { value: 'mine', label: 'Мои пары', short: 'Мои' },
] as const;

export default function ScheduleViewPicker({
  value,
  onChange,
  disabled = false,
  personal = false,
}: {
  value: ScheduleView;
  onChange: (value: ScheduleView) => void;
  disabled?: boolean;
  personal?: boolean;
}) {
  const name = useId();
  return (
    <div
      className="view-picker flex shrink-0"
      role="radiogroup"
      aria-label="Представление расписания"
    >
      {items
        .filter((i) => personal || i.value !== 'mine')
        .map((item) => (
          <label
            key={item.value}
            title={item.label}
            className={`relative flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-u-control px-2.5 text-sm font-medium has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-u-ink compact:px-2 compact:text-[13px] max-[359px]:px-1 ${item.value === 'mine' ? 'ml-2 before:absolute before:-left-1 before:h-4 before:w-px before:bg-u-line' : ''} ${disabled ? 'cursor-default opacity-50' : ''} ${value === item.value ? 'font-bold text-u-selection-ink forced-colors:text-[Highlight]' : 'text-u-muted hover:text-u-ink'}`}
          >
            <input
              className="peer sr-only"
              type="radio"
              name={name}
              value={item.value}
              aria-label={item.label}
              checked={value === item.value}
              disabled={disabled}
              onChange={() => onChange(item.value)}
            />
            <span className="absolute inset-x-0 inset-y-1.5 rounded-u-control peer-checked:bg-u-selection peer-checked:forced-colors:border-2" />
            <span className="relative whitespace-nowrap">
              {item.short}
              {item.value === 'mine' && (
                <span className="max-[370px]:hidden"> пары</span>
              )}
            </span>
          </label>
        ))}
    </div>
  );
}
