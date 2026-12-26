import type { LaneAction } from '../../comparison/model/use-week-lanes.ts';
import {
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Button } from 'unlikely-ui/button';
import { Popover } from 'unlikely-ui/popover';
import Icon from '../../../shared/ui/Icon.tsx';

export interface ColumnActions {
  pinned: boolean;
  pin: () => void;
  fold?: () => void;
  only?: () => void;
}

interface Props {
  column?: ColumnActions;
  label: string;
  trigger: ReactElement;
  children?: ReactNode;
  personal?: boolean;
  lane?: LaneAction;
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
  resourceKind?: 'lecturer' | 'auditorium';
  status?: string;
}

export default function ScheduleMenu({
  column,
  label,
  trigger,
  children,
  personal = false,
  onPersonal,
  lane,
  comparing,
  onCompare,
  spotlight = false,
  onSpotlight,
  onManage,
  onReveal,
  onRemove,
  onClearSpotlights,
  hasSpotlights = false,
  color,
  resourceKind,
  status,
}: Props) {
  const [open, setOpen] = useState(false);
  const removing = useRef(false);
  const revealing = useRef(false);
  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        if (next) {
          removing.current = false;
          revealing.current = false;
        }
        setOpen(next);
      }}
    >
      <Popover.Trigger render={trigger} />
      <Popover.Content
        className="schedule-menu w-64 max-w-[calc(100vw-32px)] max-h-[min(480px,var(--available-height))] overflow-y-auto p-2"
        positionerProps={{ align: 'start' }}
        style={{ '--chip': color } as CSSProperties}
        finalFocus={() => {
          if (revealing.current) {
            revealing.current = false;
            return onReveal?.() ?? true;
          }
          return !removing.current;
        }}
      >
        <Popover.Title className="px-2 py-1 text-sm wrap-anywhere">
          {label}
        </Popover.Title>
        {column && (
          <div className="column-actions">
            {column.fold && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  column.fold?.();
                }}
              >
                <Icon name="fold" size={17} /> Свернуть колонку
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                column.pin();
              }}
            >
              <Icon name={column.pinned ? 'undock' : 'dock'} size={17} />
              {column.pinned ? 'Открепить' : 'Закрепить слева'}
            </button>
            {column.only && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  column.only?.();
                }}
              >
                <Icon name="focus" size={17} /> Оставить только это
              </button>
            )}
          </div>
        )}
        {status && (
          <p className="mx-2 my-1 text-xs leading-relaxed text-u-muted">
            {status}
          </p>
        )}
        {children}
        <div
          className={children ? 'mt-1 border-t border-u-line-soft pt-1' : ''}
        >
          {onPersonal && (
            <Button
              variant="ghost"
              className="min-h-11 w-full justify-start text-sm [&>.u-button-label]:justify-start"
              aria-pressed={personal}
              onClick={onPersonal}
            >
              <Icon name="groups" size={18} />
              Моя группа
            </Button>
          )}
          {onCompare && (
            <Button
              variant="ghost"
              className="min-h-11 w-full justify-start text-sm [&>.u-button-label]:justify-start"
              onClick={() => {
                onCompare();
                setOpen(false);
              }}
            >
              <Icon name="week" size={18} />
              {comparing ? 'Свернуть до полосы' : 'Показать рядом с моей'}
            </Button>
          )}
          {lane?.toggleFold && !comparing && (
            <Button
              variant="ghost"
              className="min-h-11 w-full justify-start text-sm [&>.u-button-label]:justify-start"
              onClick={() => {
                lane.toggleFold?.();
                setOpen(false);
              }}
            >
              <Icon name={lane.folded ? 'expand' : 'fold'} size={18} />
              {lane.folded ? 'Развернуть на неделе' : 'Свернуть в полоску'}
            </Button>
          )}
          {lane?.toggleHidden && (
            <Button
              variant="ghost"
              title="Состав сравнения сохранится"
              className="min-h-11 w-full justify-start text-sm [&>.u-button-label]:justify-start"
              onClick={() => {
                lane.toggleHidden?.();
                setOpen(false);
              }}
            >
              <Icon name={lane.hidden ? 'visible' : 'hidden'} size={18} />
              {lane.hidden ? 'Вернуть на неделю' : 'Скрыть на неделе'}
            </Button>
          )}
          {onReveal && (
            <Button
              variant="ghost"
              className="min-h-11 w-full justify-start text-sm [&>.u-button-label]:justify-start"
              onClick={() => {
                revealing.current = true;
                setOpen(false);
              }}
            >
              <Icon name="right" size={18} />
              Показать на шкале
            </Button>
          )}
          {onSpotlight && (
            <Button
              variant="ghost"
              className={`schedule-menu-spotlight min-h-11 w-full justify-start text-sm [&>.u-button-label]:justify-start ${spotlight && resourceKind ? `resource-card resource-${resourceKind}` : ''}`}
              aria-label={`Выделить ${label}`}
              aria-pressed={spotlight}
              onClick={onSpotlight}
            >
              <Icon name="focus" size={18} />
              {spotlight ? 'Снять подсветку' : 'Выделить расписание'}
            </Button>
          )}
          {onClearSpotlights && (
            <Button
              variant="ghost"
              className="min-h-11 w-full justify-start text-sm [&>.u-button-label]:justify-start"
              disabled={!hasSpotlights}
              onClick={() => {
                onClearSpotlights();
                setOpen(false);
              }}
            >
              <Icon name="clear-focus" size={18} />
              Снять все выделения
            </Button>
          )}
          {onManage && (
            <Button
              variant="ghost"
              className="min-h-11 w-full justify-start text-sm [&>.u-button-label]:justify-start"
              onClick={() => {
                setOpen(false);
                // Let the popover return focus before the management dialog opens.
                requestAnimationFrame(onManage);
              }}
            >
              <Icon name="settings" size={18} />
              Управлять выбранными
            </Button>
          )}
          {onRemove && (
            <Button
              variant="ghost"
              className="min-h-11 w-full justify-start text-sm [&>.u-button-label]:justify-start"
              onClick={() => {
                removing.current = true;
                setOpen(false);
                // GroupStrip owns the surviving trigger/search focus.
                onRemove();
              }}
            >
              <Icon name="close" size={18} />
              Убрать расписание
            </Button>
          )}
        </div>
      </Popover.Content>
    </Popover.Root>
  );
}
