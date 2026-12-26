import {
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import {
  scheduleKey,
  selectionKind,
  kindLabel,
  kindIcon,
} from '../../../lib/schedule-ref.ts';
import Icon from '../../../shared/ui/Icon.tsx';
import type { Selection, ScheduleKind } from '../../../lib/types.ts';
import { chipColor, type GroupColors } from '../../../lib/colors.ts';
import IconButton from '../../../shared/ui/IconButton.tsx';
import {
  scheduleLabels,
  selectionLabels,
} from '../../../lib/selection-labels.ts';
import { useResourceInspector } from '../../resources/ResourceInspector.tsx';

import { useColumnOrder } from '../../schedule/model/use-column-order.ts';
import { reorderColumns } from '../../schedule/model/week-board.ts';
const moveButtonClassName =
  'min-h-11 min-w-11 shrink-0 text-u-ink hover:bg-u-well data-disabled:cursor-default data-disabled:bg-transparent data-disabled:opacity-30';

export interface ColumnControls {
  visible: string[];
  pin?: string;
  toggle: (id: string) => void;
  dock: (id: string) => void;
  onUnpin: (key: string) => void;
  undo?: () => void;
}
interface Props {
  columns?: ColumnControls;
  groups: Selection[];
  hiddenKinds?: ScheduleKind[];
  colors: GroupColors;
  filter: string;
  onReorder: (groups: Selection[]) => void;
  onRemove: (id: string) => void;
  onEmpty: () => void;
}
export default function GroupOrder({
  groups,
  hiddenKinds = [],
  columns,
  colors,
  filter,
  onReorder,
  onRemove,
  onEmpty,
}: Props) {
  const { schedules } = useResourceInspector();
  const label = schedules.length
    ? scheduleLabels(schedules)
    : selectionLabels(groups);
  const [announcement, setAnnouncement] = useState('');
  const helpId = useId();
  const list = useRef<HTMLOListElement>(null);
  const shown = groups
    .filter((group) =>
      label(group)
        .toLocaleLowerCase()
        .includes(filter.trim().toLocaleLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(scheduleKey(b) === columns?.pin) -
        Number(scheduleKey(a) === columns?.pin),
    );
  function reorder(ids: string[], from: number, to: number) {
    const next = reorderColumns(groups, ids, from, to, columns?.pin);
    if (!next) return;
    if (next.unpin) columns?.onUnpin(ids[0]);
    onReorder(next.groups);
  }
  const drag = useColumnOrder(reorder, true);
  function focus(key: string, control = 'drag') {
    requestAnimationFrame(() => {
      const row = list.current?.querySelector<HTMLElement>(
        `[data-group-id="${key}"]`,
      );
      const preferred = row?.querySelector<HTMLButtonElement>(
        `[data-order-control="${control}"]:not(:disabled)`,
      );
      (
        preferred ??
        row?.querySelector<HTMLButtonElement>('button:not(:disabled)')
      )?.focus({ preventScroll: true });
      row?.scrollIntoView({ block: 'nearest' });
    });
  }
  function move(group: Selection, index: number, offset: number) {
    const control = (document.activeElement as HTMLElement)?.dataset
      .orderControl;
    reorder(shown.map(scheduleKey), index, index + offset);
    setAnnouncement(
      `${label(group)}: позиция ${index + offset + 1} из ${shown.length}.`,
    );
    focus(scheduleKey(group), control);
  }
  function keyboard(
    event: KeyboardEvent<HTMLButtonElement>,
    group: Selection,
    index: number,
  ) {
    if (!event.altKey || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const offset = event.key === 'ArrowUp' ? -1 : 1;
    if (index + offset >= 0 && index + offset < shown.length)
      move(group, index, offset);
  }
  return (
    <>
      {columns?.undo && (
        <div className="pin-return" role="status">
          Откреплено <button onClick={columns.undo}>Вернуть</button>
        </div>
      )}
      {!shown.length && (
        <p className="text-sm text-u-muted">В выбранных нет совпадений</p>
      )}
      <ol
        data-group-order
        {...drag.handlers}
        className="mt-1 mb-0 flex list-none flex-col gap-1.5 p-0.5"
        ref={list}
      >
        {shown.map((group, index) => (
          <li
            key={scheduleKey(group)}
            data-group-id={scheduleKey(group)}
            data-sort-key={scheduleKey(group)}
            className="flex shrink-0 items-center gap-1.5 rounded-[var(--u-radius)] border border-u-line-soft bg-u-surface px-1.75 py-1 text-u-ink"
            style={
              {
                '--chip': chipColor(colors[scheduleKey(group)] ?? 0),
              } as CSSProperties
            }
          >
            <button
              type="button"
              data-drag-id={scheduleKey(group)}
              data-drag-label={label(group)}
              aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
              onKeyDown={(event) => keyboard(event, group, index)}
              data-order-control="drag"
              className="order-drag flex min-h-11 min-w-0 flex-1 cursor-grab items-center gap-2 rounded-sm border-0 bg-transparent p-0 text-left text-inherit active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-u-focus"
              aria-label={`Переместить ${label(group)}`}
              aria-describedby={helpId}
            >
              <span
                data-grip=""
                className="flex h-10 w-6 shrink-0 items-center justify-center rounded-sm bg-(--chip) text-(--u-category-ink)"
                aria-hidden="true"
              >
                <Icon name="order" size={14} />
              </span>
              <span className="min-w-0 flex-1">
                <strong className="block text-sm wrap-anywhere">
                  {label(group)}
                </strong>
                <span className="flex items-center gap-1 text-[11px]">
                  <Icon name={kindIcon(selectionKind(group))} size={11} />
                  {kindLabel(selectionKind(group))}
                  {hiddenKinds.includes(selectionKind(group)) && (
                    <>
                      <Icon name="hidden" size={11} /> Скрыто
                    </>
                  )}
                </span>
              </span>
            </button>
            {columns &&
              groups.length > 1 &&
              !hiddenKinds.includes(selectionKind(group)) && (
                <>
                  <IconButton
                    name={
                      columns.pin === scheduleKey(group) ? 'undock' : 'dock'
                    }
                    label={
                      (columns.pin === scheduleKey(group)
                        ? 'Открепить '
                        : 'Закрепить ') + label(group)
                    }
                    aria-pressed={columns.pin === scheduleKey(group)}
                    onClick={() => columns.dock(scheduleKey(group))}
                  />
                  <IconButton
                    name={
                      columns.visible.includes(scheduleKey(group))
                        ? 'visible'
                        : 'hidden'
                    }
                    label={
                      (columns.visible.includes(scheduleKey(group))
                        ? 'Свернуть '
                        : 'Показать ') + label(group)
                    }
                    disabled={
                      columns.visible.length === 1 &&
                      columns.visible.includes(scheduleKey(group))
                    }
                    onClick={() => columns.toggle(scheduleKey(group))}
                  />
                </>
              )}
            <IconButton
              label={`Переместить ${label(group)} выше`}
              name="up"
              onKeyDown={(event) => keyboard(event, group, index)}
              data-order-control="up"
              className={moveButtonClassName}
              disabled={index === 0}
              onClick={() => move(group, index, -1)}
            />
            <IconButton
              label={`Переместить ${label(group)} ниже`}
              name="down"
              onKeyDown={(event) => keyboard(event, group, index)}
              data-order-control="down"
              className={moveButtonClassName}
              disabled={index === shown.length - 1}
              onClick={() => move(group, index, 1)}
            />
            <IconButton
              label={`Убрать ${label(group)}`}
              data-group-remove={scheduleKey(group)}
              name="close"
              onKeyDown={(event) => keyboard(event, group, index)}
              data-order-control="remove"
              className={moveButtonClassName}
              onClick={() => {
                const next = shown[index + 1] ?? shown[index - 1];
                if (next)
                  list.current
                    ?.querySelector<HTMLButtonElement>(
                      `[data-group-remove="${scheduleKey(next)}"]`,
                    )
                    ?.focus({ preventScroll: true });
                onRemove(scheduleKey(group));
                setAnnouncement(`${label(group)} убрана из сравнения.`);
                if (!next) onEmpty();
                else
                  requestAnimationFrame(() =>
                    list.current
                      ?.querySelector<HTMLButtonElement>(
                        `[data-group-id="${scheduleKey(next)}"] button:not(:disabled)`,
                      )
                      ?.focus(),
                  );
              }}
            />
          </li>
        ))}
      </ol>
      <p id={helpId} className="sr-only">
        Перетащи за точки или используй Alt и стрелки вверх или вниз.
      </p>
      <p className="sr-only" aria-live="polite">
        {drag.announcement} {announcement}
      </p>
    </>
  );
}
