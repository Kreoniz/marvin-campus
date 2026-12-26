import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from 'unlikely-ui/button';
import { Combobox } from 'unlikely-ui/combobox';
import { Dialog } from 'unlikely-ui/dialog';
import { Field } from 'unlikely-ui/field';
import { Spinner } from 'unlikely-ui/spinner';
import { useResourceInspector } from '../../resources/ResourceInspector.tsx';
import { groupOptions, scheduleOptions } from '../../../lib/queries.ts';
import { STALE_GRACE, snapshotChangeAt } from '../../../lib/cache-policy.ts';
import {
  kindLabel,
  scheduleKey,
  selectionKind,
  validSelection,
} from '../../../lib/schedule-ref.ts';
import type {
  Selection,
  ScheduleKind,
  GroupSchedule,
} from '../../../lib/types.ts';
import { selectionLabel } from '../../../lib/subgroups.ts';
import {
  subgroupSearch,
  subgroupSearchBase,
  subgroupSearchTerm,
} from '../../../lib/subgroup-search.ts';
import type { GroupColors } from '../../../lib/colors.ts';
import Icon from '../../../shared/ui/Icon.tsx';
import GroupOrder from './GroupOrder.tsx';
import {
  resourceSearchOptions,
  vucSearchOptions,
} from '../../resources/api.ts';

interface Props {
  selected: Selection[];
  vucOnly?: boolean;
  hiddenKinds?: ScheduleKind[];
  week: string;
  onAdd: (selection: Selection) => void;
  children: ReactNode;
  returnFocus: RefObject<HTMLButtonElement | null>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  colors: GroupColors;
  onMove: (key: string, offset: number) => void;
  onReorder: (groups: Selection[]) => void;
  onRemove: (key: string) => void;
  focusScheduleKey: string;
}
interface SearchResult {
  selection: Selection;
  saved: boolean;
}
const plurals: Record<ScheduleKind, string> = {
  group: 'Группы',
  lecturer: 'Преподаватели',
  auditorium: 'Аудитории',
  vuc: 'ВУЦ',
};

const searchTargets: Record<ScheduleKind, string> = {
  group: 'группы',
  lecturer: 'преподавателей',
  auditorium: 'аудитории',
  vuc: 'взводы ВУЦ',
};

function ResultAction({
  added,
  schedule,
}: {
  added: boolean;
  schedule?: GroupSchedule;
}) {
  if (!added) return <Icon name="plus" size={16} />;
  const pending = schedule?.loading;
  const failed = schedule?.error && !schedule.snapshot;
  return (
    <span
      role="status"
      className="inline-flex items-center gap-1 whitespace-nowrap text-xs text-u-ink"
    >
      {pending ? (
        <Spinner
          label={null}
          size="sm"
          className="motion-reduce:animate-none"
        />
      ) : (
        <Icon name={failed ? 'alert' : 'tick'} size={14} />
      )}
      {pending ? 'Загрузка пар' : failed ? 'Нет данных' : 'Добавлено'}
    </span>
  );
}

export default function GroupPicker({
  children,
  onOpenChange,
  ...props
}: Props) {
  // A saved week opens without registering the six search queries. Keep
  // the dialog after first use to retain its input, scroll and return focus.
  const [visited, setVisited] = useState(false);
  useEffect(() => {
    if (props.open) setVisited(true);
  }, [props.open]);
  return (
    <Dialog.Root open={props.open} onOpenChange={onOpenChange}>
      {children}
      {(props.open || visited) && <ScheduleSearch {...props} />}
    </Dialog.Root>
  );
}

function ScheduleSearch({
  selected,
  vucOnly = false,
  hiddenKinds = [],
  week,
  onAdd,
  returnFocus,
  open,
  colors,
  onMove,
  onReorder,
  onRemove,
  focusScheduleKey,
}: Omit<Props, 'children' | 'onOpenChange'>) {
  const [query, setQuery] = useState('');
  const [managing, setManaging] = useState(false);
  const resultScroll = useRef<HTMLElement | null>(null);
  const savedScroll = useRef(0);
  const [debounced, setDebounced] = useState('');
  const [clock, setClock] = useState(Date.now());
  const [announcement, setAnnouncement] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const resultOrder = useRef<{
    term: string;
    positions: Map<string, number>;
  } | null>(null);
  const searchId = useId();
  const term = query.trim().toUpperCase();
  const showManagement = managing || (!term && !vucOnly);
  useEffect(() => {
    if (!open) return;
    setManaging(!!focusScheduleKey);
    if (focusScheduleKey)
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLElement>(
            `[data-group-order] [data-group-id="${focusScheduleKey}"] button:not(:disabled)`,
          )
          ?.focus(),
      );
  }, [open, focusScheduleKey]);
  const enabled = open && (vucOnly || term.length >= 2) && term === debounced;
  const selectedKeys = new Set(selected.map(scheduleKey));
  const { schedules } = useResourceInspector();
  const groups = useQuery({
    ...groupOptions(debounced),
    enabled: enabled && !vucOnly,
  });
  const fullResults = Array.isArray(groups.data?.data)
    ? groups.data.data.filter(
        (group) => validSelection(group) && selectionKind(group) === 'group',
      )
    : [];
  const subgroupRequest = subgroupSearchTerm(debounced);
  const fullSearchConfirmed =
    enabled &&
    !vucOnly &&
    groups.isSuccess &&
    Array.isArray(groups.data.data) &&
    !groups.isFetching &&
    !groups.isError &&
    !groups.data.stale &&
    Date.parse(groups.data.expiresAt) >= Date.now();
  const baseEnabled =
    fullSearchConfirmed &&
    !!subgroupRequest &&
    !groups.data.data.some(
      (group) =>
        validSelection(group) && group.label.trim().toUpperCase() === debounced,
    );
  const baseGroups = useQuery({
    ...groupOptions(subgroupRequest?.base ?? ''),
    enabled: baseEnabled,
  });
  const baseResults = Array.isArray(baseGroups.data?.data)
    ? baseGroups.data.data.filter(
        (group) => validSelection(group) && selectionKind(group) === 'group',
      )
    : [];
  const subgroupBase =
    baseEnabled &&
    baseGroups.isSuccess &&
    Array.isArray(baseGroups.data.data) &&
    !baseGroups.isFetching &&
    !baseGroups.data.stale &&
    Date.parse(baseGroups.data.expiresAt) >= Date.now()
      ? subgroupSearchBase(debounced, fullResults, baseResults)
      : undefined;
  // A cold search has no remembered subgroup catalogue. Reuse the ordinary
  // selected-week query only after the complete/base names establish one ID.
  const subgroupWeek = useQuery({
    ...scheduleOptions(subgroupBase?.id ?? 0, week),
    enabled: !!subgroupBase,
  });
  const lecturers = useQuery({
    ...resourceSearchOptions('lecturer', debounced),
    enabled: enabled && !vucOnly,
  });
  const rooms = useQuery({
    ...resourceSearchOptions('auditorium', debounced),
    enabled: enabled && !vucOnly,
  });
  const vuc = useQuery({ ...vucSearchOptions(debounced), enabled });
  const sources = [
    { kind: 'group' as const, query: groups },
    { kind: 'lecturer' as const, query: lecturers },
    { kind: 'auditorium' as const, query: rooms },
    { kind: 'vuc' as const, query: vuc },
    ...(baseEnabled ? [{ kind: 'group' as const, query: baseGroups }] : []),
  ].filter((source) => !vucOnly || source.kind === 'vuc');
  const now = Math.max(clock, Date.now());
  const deadlines = sources.flatMap(({ query: search }) => {
    const expires = Date.parse(search.data?.expiresAt ?? '');
    if (!Number.isFinite(expires) || now > expires + STALE_GRACE) return [];
    return [now <= expires ? expires + 1 : expires + STALE_GRACE + 1];
  });
  const subgroupChange = snapshotChangeAt(subgroupWeek.data, week, now);
  if (subgroupBase && subgroupChange !== undefined)
    deadlines.push(subgroupChange);
  const changeAt = deadlines.length ? Math.min(...deadlines) : undefined;
  useEffect(() => {
    if (!open || changeAt === undefined) return;
    const timer = setTimeout(
      () => setClock(Date.now()),
      Math.min(2_147_483_647, Math.max(1, changeAt - Date.now())),
    );
    return () => clearTimeout(timer);
  }, [open, changeAt]);
  useEffect(() => {
    if (!open || (!vucOnly && term.length < 2)) {
      setDebounced('');
      return;
    }
    const timer = setTimeout(() => setDebounced(term), 300);
    return () => clearTimeout(timer);
  }, [term, open, vucOnly]);
  const subgroupChoice =
    subgroupBase && subgroupWeek.isSuccess && !subgroupWeek.isFetching
      ? subgroupSearch(
          debounced,
          fullResults,
          baseResults,
          subgroupWeek.data,
          week,
          now,
        )
      : undefined;
  const knownPositions =
    resultOrder.current?.term === term
      ? resultOrder.current.positions
      : undefined;
  const appendPosition = Number.MAX_SAFE_INTEGER;
  const isExactGroup = ({ selection }: SearchResult) =>
    selectionKind(selection) === 'group' &&
    selection.label.trim().toUpperCase() === term;
  const visible: SearchResult[] = !enabled
    ? []
    : sources
        .flatMap(({ kind, query: search }) => {
          if (search === baseGroups)
            return subgroupChoice
              ? [{ selection: subgroupChoice, saved: false }]
              : subgroupBase
                ? [{ selection: subgroupBase, saved: false }]
                : [];
          const snapshot = search.data;
          const expires = Date.parse(snapshot?.expiresAt ?? '');
          if (
            !snapshot ||
            !Array.isArray(snapshot.data) ||
            !Number.isFinite(expires) ||
            now > expires + STALE_GRACE
          )
            return [];
          return snapshot.data
            .filter(
              (item) => validSelection(item) && selectionKind(item) === kind,
            )
            .map((selection) => ({
              selection,
              saved: snapshot.stale || search.isError || now > expires,
            }));
        })
        .filter(
          (result) =>
            !subgroupChoice ||
            scheduleKey(result.selection) !== scheduleKey(subgroupChoice) ||
            result.selection === subgroupChoice,
        )
        .sort(
          (a, b) =>
            (knownPositions?.get(scheduleKey(a.selection)) ?? appendPosition) -
              (knownPositions?.get(scheduleKey(b.selection)) ??
                appendPosition) ||
            Number(isExactGroup(b)) - Number(isExactGroup(a)) ||
            Number(selectedKeys.has(scheduleKey(a.selection))) -
              Number(selectedKeys.has(scheduleKey(b.selection))),
        );
  // Keep the combobox's keyboard index and the positions of published rows as
  // independent sources finish. For new arrivals prefer an exact match, then
  // a result the user can add with ArrowDown and Enter.
  useLayoutEffect(() => {
    resultOrder.current = {
      term,
      positions: new Map(
        visible.map(({ selection }, index) => [scheduleKey(selection), index]),
      ),
    };
  });
  // A directory may still be refreshing while its cached matches are usable.
  const pending = enabled
    ? sources.filter(({ query }) => query.isFetching)
    : [];
  const checkingSubgroup = !!subgroupBase && subgroupWeek.isFetching;
  const waitingForInput =
    open && (vucOnly || term.length >= 2) && term !== debounced;
  const progress = waitingForInput
    ? 'Ищем расписания…'
    : checkingSubgroup || pending.some(({ query }) => query === baseGroups)
      ? 'Проверяем подгруппу…'
      : pending.length === 1
        ? `${pending[0].query.isPending ? 'Ищем' : 'Обновляем'} ${searchTargets[pending[0].kind]}…`
        : pending.length > 0
          ? `Ищем в ${pending.length} разделах…`
          : '';
  const issues = !enabled
    ? []
    : sources.flatMap(({ kind, query: search }) => {
        const expires = Date.parse(search.data?.expiresAt ?? '');
        const expired =
          !!search.data &&
          (!Number.isFinite(expires) || now > expires + STALE_GRACE);
        const message =
          search.error?.message ||
          (search.data && !Array.isArray(search.data.data)
            ? 'Сервер вернул непонятный список.'
            : '') ||
          (expired
            ? 'Срок хранения результатов истёк.'
            : search.fetchStatus === 'paused'
              ? 'Нет сети.'
              : '');
        return message ? [{ kind, message, query: search }] : [];
      });
  const empty = !progress && !visible.length && !issues.length;
  return (
    <Dialog.Content
      showCloseButton={false}
      className="schedule-search flex h-[min(560px,calc(100dvh-24px))] w-[min(500px,calc(100vw-24px))] max-h-[calc(100dvh-24px)] flex-col overflow-y-auto p-4"
      initialFocus={() =>
        (focusScheduleKey
          ? document.querySelector<HTMLElement>(
              `[data-group-order] [data-group-id="${focusScheduleKey}"] button:not(:disabled):not([data-group-remove])`,
            )
          : null) ??
        input.current ??
        true
      }
      finalFocus={() =>
        (focusScheduleKey
          ? Array.from(
              document.querySelectorAll<HTMLButtonElement>(
                `[data-drag-id="${focusScheduleKey}"]`,
              ),
            ).find((button) => button.offsetParent !== null)
          : null) ??
        returnFocus.current ??
        document.querySelector<HTMLButtonElement>('.welcome .add-group') ??
        true
      }
    >
      <div className="mb-1 flex shrink-0 items-center justify-between gap-3">
        <Dialog.Title className="m-0 text-xl leading-6">
          {vucOnly ? 'Расписания ВУЦ' : 'Расписания'}
        </Dialog.Title>
        {!vucOnly && (
          <a
            href="/vuc"
            className="ml-auto inline-flex min-h-11 items-center text-xs font-medium text-u-selection-ink"
            aria-label="Расписания ВУЦ"
          >
            ВУЦ →
          </a>
        )}
        <Dialog.Close
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              className="min-h-11 min-w-11 shrink-0"
              aria-label="Закрыть выбор расписаний"
            />
          }
        >
          <Icon name="close" />
        </Dialog.Close>
      </div>
      <Dialog.Description className="sr-only">
        {vucOnly
          ? 'Найди расписание ВУЦ по номеру. Можно выбрать несколько.'
          : 'Найди группу, преподавателя, аудиторию или ВУЦ. Все расписания добавляются в один календарь.'}
      </Dialog.Description>
      <Field.Root className="flex min-h-0 flex-1 flex-col">
        <Combobox.Root<SearchResult>
          inline
          open
          items={showManagement ? [] : visible}
          filter={null}
          value={null}
          inputValue={query}
          onInputValueChange={(value, details) => {
            if (details.reason !== 'item-press') {
              setQuery(value);
              setManaging(false);
            }
          }}
          itemToStringLabel={(result) => selectionLabel(result.selection)}
          isItemEqualToValue={(a, b) =>
            scheduleKey(a.selection) === scheduleKey(b.selection)
          }
          onValueChange={(result) => {
            if (
              result &&
              !selectedKeys.has(scheduleKey(result.selection)) &&
              selected.length < 30
            ) {
              onAdd(result.selection);
              setAnnouncement(
                `${selectionLabel(result.selection)}: расписание добавлено.`,
              );
              input.current?.focus({ preventScroll: true });
            }
          }}
        >
          <div className="relative shrink-0">
            <span className="pointer-events-none absolute inset-y-0 left-3 z-1 flex items-center text-u-muted">
              <Icon name="search" />
            </span>
            <Combobox.Input
              className="min-h-11 w-full pl-10 text-base"
              id={searchId}
              ref={input}
              placeholder={
                vucOnly ? 'Например, 431' : 'ФИТ-232, Иванов, 8-201, ВУЦ'
              }
              autoComplete="off"
            />
          </div>
          <div className="flex min-h-11 shrink-0 items-center justify-between gap-2">
            <Field.Label className="sr-only" htmlFor={searchId}>
              {vucOnly ? 'Номер ВУЦ' : 'Что найти'}
            </Field.Label>
            <Combobox.Status
              className="m-0 flex min-w-0 items-center gap-1.5 p-0 text-xs font-medium text-u-selection-ink"
              aria-atomic="true"
            >
              {!showManagement &&
                (progress ? (
                  <>
                    <Spinner
                      label={null}
                      size="sm"
                      className="shrink-0 motion-reduce:animate-none text-(--u-selection-ink)"
                    />
                    <span>{progress}</span>
                  </>
                ) : issues.length ? (
                  'Поиск неполный'
                ) : visible.length ? (
                  `Найдено · ${visible.length}`
                ) : null)}
            </Combobox.Status>

            {managing && (term || vucOnly) ? (
              <Button
                variant="ghost"
                className="min-h-11 px-1 text-xs"
                onClick={() => {
                  setManaging(false);
                  requestAnimationFrame(() => {
                    input.current?.focus({ preventScroll: true });
                    if (resultScroll.current)
                      resultScroll.current.scrollTop = savedScroll.current;
                  });
                }}
              >
                <Icon name="left" size={16} />
                Назад к поиску
              </Button>
            ) : (term || vucOnly) && selected.length ? (
              <Button
                variant="ghost"
                className="min-h-11 px-1 text-xs"
                onClick={() => {
                  savedScroll.current = resultScroll.current?.scrollTop ?? 0;
                  setManaging(true);
                }}
              >
                Выбраны · {selected.length} <Icon name="right" size={14} />
              </Button>
            ) : selected.length ? (
              <p className="my-2 text-xs text-u-muted">
                Выбраны · {selected.length}
              </p>
            ) : null}
          </div>
          {selected.length >= 30 && (
            <p className="m-0 text-xs text-u-muted">
              Выбраны все 30. Убери одно, чтобы добавить другое.
            </p>
          )}
          {showManagement && (
            <section
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
              aria-label="Выбранные расписания"
            >
              {selected.length ? (
                <GroupOrder
                  hiddenKinds={hiddenKinds}
                  groups={selected}
                  colors={colors}
                  onMove={onMove}
                  onReorder={onReorder}
                  onRemove={onRemove}
                  onEmpty={() => {
                    setManaging(false);
                    input.current?.focus({ preventScroll: true });
                  }}
                />
              ) : (
                <p className="my-3 text-sm text-u-muted">
                  {vucOnly
                    ? 'Найди расписание ВУЦ по номеру.'
                    : 'Начни с названия группы, фамилии или аудитории.'}
                </p>
              )}
            </section>
          )}
          {!showManagement && empty && (
            <Combobox.Empty className="mx-2 mt-3 text-sm text-u-muted">
              {!vucOnly && term.length < 2
                ? 'Введи хотя бы 2 символа.'
                : 'Ничего не найдено. Попробуй другое название.'}
            </Combobox.Empty>
          )}
          <div
            className={`mt-2 min-h-0 flex-1 ${visible.length ? 'grid-rows-[minmax(0,1fr)_auto]' : 'grid-rows-[0_minmax(0,1fr)]'} overflow-hidden ${showManagement ? 'hidden' : 'grid'}`}
          >
            <Combobox.List
              ref={(node) => {
                resultScroll.current = node;
              }}
              className="h-full min-h-0 max-h-none overflow-y-auto overscroll-contain p-0"
            >
              {(result: SearchResult) => {
                const { selection, saved } = result;
                const key = scheduleKey(selection);
                const added = selectedKeys.has(key);
                const schedule = added
                  ? schedules.find((row) => scheduleKey(row.selection) === key)
                  : undefined;
                const kind = kindLabel(selectionKind(selection));
                const description = [
                  selection.description,
                  saved && 'сохранено',
                ]
                  .filter(Boolean)
                  .join(' · ');
                return (
                  <Combobox.Item
                    className="min-h-12 border-b border-u-line-soft px-2 py-2 data-disabled:opacity-100 [&>span:first-child]:w-full"
                    key={key}
                    value={result}
                    disabled={added || selected.length >= 30}
                  >
                    <span className="flex w-full items-center gap-2.5">
                      <span
                        className="inline-flex size-8 shrink-0 items-center justify-center rounded-u-control bg-u-selection text-sm font-bold text-u-selection-ink"
                        title={kind}
                        aria-hidden="true"
                      >
                        {kind[0]}
                      </span>
                      <span className="sr-only">{kind} </span>
                      <span className="min-w-0 flex-1">
                        <strong
                          className={`block text-[15px] leading-5 wrap-anywhere ${added ? 'text-u-muted' : ''}`}
                        >
                          {selectionLabel(selection)}
                        </strong>
                        {description && (
                          <small className="mt-0.5 block text-xs leading-4 text-u-muted wrap-anywhere">
                            {description}
                          </small>
                        )}
                      </span>
                      <span className="inline-flex w-24 shrink-0 items-center justify-end">
                        <ResultAction added={added} schedule={schedule} />
                      </span>
                    </span>
                  </Combobox.Item>
                );
              }}
            </Combobox.List>
            <div
              className="m-0 max-h-28 overflow-y-auto p-0 text-[13px] leading-4.5 text-u-muted"
              role="status"
            >
              {issues.map(({ kind, message, query: search }) => (
                <span key={kind} className="mt-1 block">
                  {plurals[kind]}: {message}{' '}
                  <button
                    type="button"
                    className="min-h-6 cursor-pointer rounded-sm border-0 bg-transparent p-0 text-inherit underline focus-visible:outline-2 focus-visible:outline-u-ink"
                    disabled={
                      search.isFetching || search.fetchStatus === 'paused'
                    }
                    onClick={() => void search.refetch()}
                  >
                    Повторить
                  </button>
                </span>
              ))}
            </div>
          </div>
        </Combobox.Root>
        <span className="sr-only" role="status">
          {announcement}
        </span>
      </Field.Root>
    </Dialog.Content>
  );
}

export function GroupPickerTrigger({
  labelled = false,
  buttonRef,
  onClick,
}: {
  labelled?: boolean;
  buttonRef?: RefObject<HTMLButtonElement | null>;
  onClick?: () => void;
}) {
  return (
    <Dialog.Trigger
      ref={buttonRef}
      onClick={onClick}
      render={
        <Button
          className={
            labelled
              ? 'add-group compact:min-h-11'
              : 'add-group compact:size-11 compact:min-h-11 compact:min-w-11 compact:p-0'
          }
          variant={labelled ? 'primary' : 'secondary'}
          aria-label={labelled ? 'Найти расписание' : 'Расписания'}
        />
      }
    >
      <Icon name={labelled ? 'plus' : 'search'} />
      <span className={labelled ? undefined : 'compact:hidden'}>
        {labelled ? 'Найти расписание' : 'Расписания'}
      </span>
    </Dialog.Trigger>
  );
}
