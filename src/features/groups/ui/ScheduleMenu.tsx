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
import { kindIcon } from '../../../lib/schedule-ref.ts';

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

function MenuAction({
  icon,
  children,
  ...props
}: {
  icon: string;
  children: ReactNode;
  onClick: () => void;
  title?: string;
  'aria-pressed'?: boolean;
  'aria-label'?: string;
}) {
  return (
    <Button
      variant="ghost"
      className="min-h-11 w-full justify-start text-sm [&>.u-button-label]:w-full [&>.u-button-label]:justify-start"
      {...props}
    >
      <Icon name={icon} size={18} />
      {children}
      {props['aria-pressed'] && (
        <span className="ml-auto text-(--u-accent-text)">
          <Icon name="tick" size={16} />
        </span>
      )}
    </Button>
  );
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
  const [more, setMore] = useState(false);
  const hasMore = onManage || onRemove || (hasSpotlights && onClearSpotlights);
  const hasActions =
    column ||
    children ||
    onPersonal ||
    onSpotlight ||
    onCompare ||
    lane?.toggleFold ||
    lane?.toggleHidden ||
    onReveal;
  const removing = useRef(false);
  const revealing = useRef(false);
  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setMore(false);
          removing.current = false;
          revealing.current = false;
        }
        setOpen(next);
      }}
    >
      <Popover.Trigger render={trigger} />
      <Popover.Content
        className="schedule-menu w-72 max-w-[calc(100vw-32px)] max-h-(--available-height) overflow-y-auto overscroll-contain p-2"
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
        <div className="flex min-h-11 items-center gap-2 pl-2">
          <Popover.Title className="m-0 flex min-w-0 flex-1 items-center gap-2 text-sm wrap-anywhere">
            <span className="shrink-0 text-(--chip)">
              {resourceKind ? (
                <Icon name={kindIcon(resourceKind)} size={16} />
              ) : (
                <span className="block size-2 rounded-full bg-current" />
              )}
            </span>
            {label}
          </Popover.Title>
          {hasMore && hasActions && (
            <Button
              variant="ghost"
              className="min-h-11 px-2 text-xs text-u-muted"
              onClick={() => setMore(!more)}
            >
              {more ? (
                <>
                  <Icon name="left" size={14} /> Назад
                </>
              ) : (
                <>
                  Ещё <Icon name="right" size={14} />
                </>
              )}
            </Button>
          )}
        </div>
        {status && (
          <p className="mx-2 my-1 text-xs leading-relaxed text-u-muted">
            {status}
          </p>
        )}
        {!more && (
          <>
            {children}
            {column && (
              <div className="column-actions">
                {column.fold && (
                  <button
                    type="button"
                    aria-label="Свернуть колонку"
                    onClick={() => {
                      setOpen(false);
                      column.fold?.();
                    }}
                  >
                    <Icon name="fold" size={17} /> Свернуть
                  </button>
                )}
                {column.only && (
                  <button
                    type="button"
                    aria-label="Оставить только это"
                    onClick={() => {
                      setOpen(false);
                      column.only?.();
                    }}
                  >
                    <Icon name="focus" size={17} /> Только это
                  </button>
                )}
                <button
                  type="button"
                  aria-label={column.pinned ? 'Открепить' : 'Закрепить слева'}
                  onClick={() => {
                    setOpen(false);
                    column.pin();
                  }}
                >
                  <Icon name={column.pinned ? 'undock' : 'dock'} size={17} />
                  {column.pinned ? 'Открепить' : 'Закрепить'}
                </button>
              </div>
            )}
            <div>
              {onPersonal && (
                <MenuAction
                  icon="groups"
                  aria-pressed={personal}
                  onClick={onPersonal}
                >
                  Моя группа
                </MenuAction>
              )}
              {onCompare && (
                <MenuAction
                  icon="week"
                  onClick={() => {
                    onCompare();
                    setOpen(false);
                  }}
                >
                  {comparing ? 'Свернуть до полосы' : 'Показать рядом с моей'}
                </MenuAction>
              )}
              {lane?.toggleFold && !comparing && (
                <MenuAction
                  icon={lane.folded ? 'expand' : 'fold'}
                  onClick={() => {
                    lane.toggleFold?.();
                    setOpen(false);
                  }}
                >
                  {lane.folded ? 'Развернуть на неделе' : 'Свернуть в полоску'}
                </MenuAction>
              )}
              {lane?.toggleHidden && (
                <MenuAction
                  icon={lane.hidden ? 'visible' : 'hidden'}
                  title="Состав сравнения сохранится"
                  onClick={() => {
                    lane.toggleHidden?.();
                    setOpen(false);
                  }}
                >
                  {lane.hidden ? 'Вернуть на неделю' : 'Скрыть на неделе'}
                </MenuAction>
              )}
              {onReveal && (
                <MenuAction
                  icon="right"
                  onClick={() => {
                    revealing.current = true;
                    setOpen(false);
                  }}
                >
                  Показать на шкале
                </MenuAction>
              )}
              {onSpotlight && (
                <MenuAction
                  icon="focus"
                  aria-label={`Подсветка ${label}`}
                  aria-pressed={spotlight}
                  onClick={onSpotlight}
                >
                  Подсветка
                </MenuAction>
              )}
            </div>
          </>
        )}
        {(more || !hasActions) && (
          <div>
            {onClearSpotlights && hasSpotlights && (
              <MenuAction
                icon="clear-focus"
                onClick={() => {
                  onClearSpotlights();
                  setOpen(false);
                }}
              >
                Снять все выделения
              </MenuAction>
            )}
            {onManage && (
              <MenuAction
                icon="settings"
                onClick={() => {
                  setOpen(false);
                  // Let the popover return focus before the management dialog opens.
                  requestAnimationFrame(onManage);
                }}
              >
                Управлять выбранными
              </MenuAction>
            )}
            {onRemove && (
              <MenuAction
                icon="close"
                onClick={() => {
                  removing.current = true;
                  setOpen(false);
                  // GroupStrip owns the surviving trigger/search focus.
                  onRemove();
                }}
              >
                Убрать расписание
              </MenuAction>
            )}
          </div>
        )}
      </Popover.Content>
    </Popover.Root>
  );
}
