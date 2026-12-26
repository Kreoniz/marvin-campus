import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import { Alert } from 'unlikely-ui/alert';
import { Input } from 'unlikely-ui/input';
import { Button } from 'unlikely-ui/button';
import { Card } from 'unlikely-ui/card';
import { Theme, type Appearance } from 'unlikely-ui/theme';
import { Toast } from 'unlikely-ui/toast';
import { useDisplayFlag } from '../../lib/use-display-flag.ts';
import { useWeekLanes } from './model/use-week-lanes.ts';
import { useComparison, type Notify } from './model/use-comparison.ts';
import { initAnalytics, track } from '../../lib/analytics.ts';
import { usePwa } from '../../lib/pwa.ts';
import { scheduleNavigation } from '../../lib/keyboard.ts';
import { monday, omskToday } from '../../lib/dates.ts';
import { compareDay } from '../../lib/domain.ts';
import useScheduleHotkeys from './model/use-schedule-hotkeys.ts';
import SiteHeader from '../../app/ui/SiteHeader.tsx';
import ReleaseNotesDialog from '../../app/ui/ReleaseNotesDialog.tsx';
import GroupPicker from '../groups/ui/GroupPicker.tsx';
import ComparisonToolbar from './ui/ComparisonToolbar.tsx';
import ComparisonStatus from './ui/ComparisonStatus.tsx';
import MobileDayNav from './ui/MobileDayNav.tsx';
import Calendar from '../schedule/ui/Calendar.tsx';
import WeekBoard from '../schedule/ui/WeekBoard.tsx';
import { useDayNavigation } from './model/use-day-navigation.ts';
import {
  changeColumns,
  shownColumns,
  type ColumnChoice,
  type ColumnChange,
} from '../schedule/model/week-board.ts';
import SourceDayCalendar, {
  type SourceDayCalendarHandle,
} from '../schedule/ui/SourceDayCalendar.tsx';
import ComparisonSummary from './ui/ComparisonSummary.tsx';
import Icon from '../../shared/ui/Icon.tsx';
import DisplaySettings from './ui/DisplaySettings.tsx';
import type { CalendarLayers } from '../schedule/ui/ComparisonHighlights.tsx';
import PersonalWeek from '../schedule/ui/PersonalWeek.tsx';
import DayAgenda from '../schedule/ui/DayAgenda.tsx';
import type { ScheduleKind, Selection } from '../../lib/types.ts';
import {
  isGroup,
  supportsPersonalView,
  scheduleKey,
  selectionKind,
} from '../../lib/schedule-ref.ts';
import HelpDialog from '../../app/ui/HelpDialog.tsx';
import VucSources from '../resources/VucSources.tsx';
import VucDayNav from '../resources/VucDayNav.tsx';
import VucCatalogue from '../resources/VucCatalogue.tsx';
import { nearestVucDate } from '../../lib/vuc-navigation.ts';
import { savedSpotlights, rememberSpotlights } from '../../lib/spotlights.ts';
import { ResourceProvider } from '../resources/ResourceInspector.tsx';
import ScheduleViewPicker, {
  type ScheduleView,
} from './ui/ScheduleViewPicker.tsx';
import CurrentLesson from './ui/CurrentLesson.tsx';
import PlanBar from './ui/PlanBar.tsx';
import {
  rememberScheduleView,
  savedScheduleView,
} from '../../lib/view-preference.ts';

const compactQuery =
  '(max-width: 700px), (max-width: 1000px) and (max-height: 500px)';
const personalGroupKey = 'campus-personal-group';

export default function ComparisonPage({
  vucOnly = false,
}: {
  vucOnly?: boolean;
}) {
  const manager = Toast.useToastManager();
  const searchMutation = useRef(false);
  const notify = useCallback<Notify>(
    (message, kind = 'success') => {
      if (searchMutation.current && kind === 'success') return;
      manager.add({ title: message, type: kind === 'error' ? 'danger' : kind });
    },
    [manager],
  );
  const [preferredView, setScheduleView] = useState<ScheduleView>(
    () => savedScheduleView(vucOnly) ?? (vucOnly ? 'list' : 'week'),
  );
  const [personalGroup, setPersonalGroup] = useState(() => {
    try {
      return localStorage.getItem(personalGroupKey) ?? '';
    } catch {
      return '';
    }
  });
  const [personalFriend, setPersonalFriend] = useState('');
  const [columns, choose] = useState<ColumnChoice>({ folded: [] });
  const [released, setReleased] = useState<string>();
  const [minimum, setMinimum] = useState(0);
  const [query, setQuery] = useState('');
  function setColumns(next: ColumnChoice) {
    setReleased(undefined);
    choose(next);
  }
  function unpin(key: string) {
    choose({ ...columns, pin: null });
    setReleased(key);
  }
  const { view, links, source, colors, subgroupCatalog, temporary, adopt } =
    useComparison(
      notify,
      vucOnly,
      preferredView !== 'week',
      preferredView === 'mine' && !vucOnly
        ? { owner: personalGroup, friend: personalFriend }
        : undefined,
      [columns.pin ?? '', personalGroup],
    );
  const pwa = usePwa();
  const [theme, setTheme] = useState<Appearance>(
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  );
  const [mobile, setMobile] = useState(() => matchMedia(compactQuery).matches);
  const canReadPersonal = !vucOnly && view.groups.some(isGroup);
  const scheduleView =
    preferredView === 'mine' && !canReadPersonal ? 'week' : preferredView;
  const [dayReveal, setDayReveal] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const [personalWeek, setPersonalWeek] = useDisplayFlag(
    'campus-personal-week',
    false,
  );
  const [foldFriends, setFoldFriends] = useDisplayFlag(
    'campus-fold-friends',
    false,
  );
  const [companion, setCompanion] = useState('');
  function togglePersonalGroup(id: string) {
    const next = personalGroup === id ? '' : id;
    setCompanion('');
    setPersonalFriend('');
    lanes.reset();
    setPersonalGroup(next);
    try {
      if (next) localStorage.setItem(personalGroupKey, next);
      else localStorage.removeItem(personalGroupKey);
    } catch {}
  }
  const [spotlightGroupIds, setSpotlightGroupIds] = useState(() =>
    savedSpotlights(vucOnly),
  );
  const addGroupRef = useRef<HTMLButtonElement>(null);
  const dayCalendarRef = useRef<SourceDayCalendarHandle>(null);
  const [orderOpen, setOrderOpen] = useState(false);
  const [layers, setLayers] = useState<CalendarLayers>({
    presence: true,
    free: true,
  });
  const [orderFocus, setOrderFocus] = useState('');
  const [hiddenKinds, setHiddenKinds] = useState<ScheduleKind[]>([]);
  const [orderedLanes, toggleOrderedLanes] = useDisplayFlag(
    'campus-ordered-lanes',
    true,
  );
  const [expandedWeek, setExpandedWeek] = useDisplayFlag(
    'campus-expanded-week',
    false,
  );

  const [vimHotkeys, toggleVimHotkeys] = useDisplayFlag(
    'campus-vim-hotkeys',
    true,
  );
  const groups = view.groups,
    week = view.week,
    day = view.day,
    mode = view.mode;
  const busy = links.opening || source.pending;
  const phoneWeek = mobile && !vucOnly && scheduleView === 'week';
  const generalWeek = !vucOnly && scheduleView === 'week';
  const board =
    !vucOnly &&
    ((scheduleView === 'day' && orderedLanes) ||
      (generalWeek && !expandedWeek)) &&
    groups.length > 0 &&
    !links.opening &&
    !links.error;
  const { openDay, selectScreen } = useDayNavigation(
    view,
    links,
    scheduleView,
    setScheduleView,
  );
  const roster = groups.filter((g) => !hiddenKinds.includes(selectionKind(g)));
  const shown = shownColumns(roster, columns, personalGroup);
  function change(action: ColumnChange) {
    setColumns(changeColumns(shown, roster.map(scheduleKey), action));
  }
  const undo =
    released && groups.some((g) => scheduleKey(g) === released)
      ? () => change({ type: 'pin', key: released })
      : undefined;
  function manageSchedules(key: string, term = '') {
    setQuery(term);
    setOrderFocus(key);
    setOrderOpen(true);
  }
  function spotlight(id: string) {
    setSpotlightGroupIds((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  }
  const listResult =
    scheduleView === 'list' &&
    !links.opening &&
    !groups.some((group) => hiddenKinds.includes(selectionKind(group)))
      ? compareDay(source.schedules, day)
      : undefined;
  const inlineComparison =
    listResult?.complete && listResult.presence.length ? listResult : undefined;
  const spotlightIds = useMemo(
    () =>
      groups.length > 1
        ? spotlightGroupIds.filter((id) =>
            groups.some(
              (group) =>
                scheduleKey(group) === id &&
                !hiddenKinds.includes(selectionKind(group)),
            ),
          )
        : [],
    [groups, spotlightGroupIds, hiddenKinds],
  );
  const spotlightLabel =
    groups
      .filter((group) => spotlightIds.includes(scheduleKey(group)))
      .map((group) => group.label)
      .join(', ') || undefined;
  const mySchedule =
    !vucOnly && supportsPersonalView(groups) && !hiddenKinds.includes('group')
      ? source.schedules.find(
          (row) => scheduleKey(row.selection) === personalGroup,
        )
      : undefined;
  const companionKey =
    groups.length > 2 &&
    companion !== personalGroup &&
    groups.some((group) => scheduleKey(group) === companion)
      ? companion
      : undefined;
  const lanes = useWeekLanes(
    groups,
    hiddenKinds,
    scheduleView === 'week' && orderedLanes && !vucOnly,
    !!mySchedule && personalWeek,
    personalGroup,
    companionKey,
  );
  const canFocusWeek = scheduleView === 'week' && orderedLanes && !!mySchedule;
  useEffect(() => {
    if (links.opening || links.error) return;
    // Temporary links must not prune the saved workspace's highlights.
    const selected = view.savedGroups;
    const viewed = view.groups;
    const next =
      Math.max(selected.length, viewed.length) > 1
        ? spotlightGroupIds.filter((id) =>
            [...selected, ...viewed].some((group) => scheduleKey(group) === id),
          )
        : [];
    if (next.length !== spotlightGroupIds.length) setSpotlightGroupIds(next);
    else rememberSpotlights(next, vucOnly);
  }, [groups, spotlightGroupIds, links.opening, links.error, view, vucOnly]);
  const addSchedule = useCallback(
    (selection: Selection) => {
      if (
        view.groups.some(
          (current) => scheduleKey(current) === scheduleKey(selection),
        )
      ) {
        notify(`${selection.label} уже в календаре.`, 'info');
        return;
      }
      if (view.groups.length >= 30) {
        notify(
          'Можно выбрать до 30 расписаний. Убери одно, чтобы добавить другое.',
          'info',
        );
        return;
      }
      if (scheduleView === 'mine') {
        if (!isGroup(selection)) {
          setPersonalFriend('');
          setScheduleView('week');
        } else if (personalGroup) setPersonalFriend(scheduleKey(selection));
      }
      view.addSchedule(
        selection,
        !view.groups.length ? nearestVucDate(selection, view.day) : undefined,
      );
    },
    [view, notify, scheduleView, personalGroup],
  );
  function fromSearch(action: () => void) {
    searchMutation.current = true;
    try {
      action();
    } finally {
      searchMutation.current = false;
    }
  }
  function selectFormat(value: ScheduleView) {
    view.cancelInitialDate();
    rememberScheduleView(vucOnly, value);
    if (value === scheduleView) return;
    setPersonalFriend('');
    selectScreen(value);
    track('mobile_view_changed', { view: value });
  }
  const selectWeekDate = useCallback(
    (date: string) => {
      // Tapping the current date returns to its first lane without new history.
      if (date === view.day) setDayReveal((current) => current + 1);
      view.selectDay(date);
    },
    [view],
  );
  function selectToday() {
    view.cancelInitialDate();
    const today = omskToday();
    if (view.day !== today || view.week !== monday(today))
      view.selectDate(today);
    // A repeated request must also reveal an already selected, offscreen day.
    setDayReveal((current) => current + 1);
  }

  useScheduleHotkeys({
    view,
    enabled: vimHotkeys && !links.opening && !links.error,
    onSearch: () => {
      setOrderFocus('');
      setOrderOpen(true);
    },
    onView: selectFormat,
    onHelp: () => setHelpOpen(true),
    onToday: selectToday,
  });

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    const bar = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );
    if (bar) bar.content = getComputedStyle(root).backgroundColor;
  }, [theme]);
  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem('campus-theme', next);
    } catch {}
    track('theme_changed', { theme: next });
  }
  useEffect(() => {
    document.title = `${vucOnly ? 'ВУЦ · ' : ''}Кампус — ${groups.length ? groups.map((group) => group.label).join(' + ') : 'найдём время пересечься'}`;
  }, [groups, vucOnly]);
  useEffect(() => {
    void initAnalytics();
    const size = matchMedia(compactQuery);
    const preference = matchMedia('(prefers-color-scheme: dark)');
    const resize = () => setMobile(size.matches);
    const applyTheme = () => {
      try {
        const saved = localStorage.getItem('campus-theme');
        if (saved === 'light' || saved === 'dark') return;
      } catch {}
      setTheme(preference.matches ? 'dark' : 'light');
    };
    size.addEventListener('change', resize);
    preference.addEventListener('change', applyTheme);
    return () => {
      size.removeEventListener('change', resize);
      preference.removeEventListener('change', applyTheme);
    };
  }, []);
  useEffect(() => {
    const navigate = (event: KeyboardEvent) => {
      if (
        links.opening ||
        links.error ||
        !(event.target instanceof HTMLElement)
      )
        return;
      const target = event.target;
      const openPopup = [
        ...document.querySelectorAll<HTMLElement>(
          '[role="dialog"], [role="menu"], [role="listbox"]',
        ),
      ].some(
        (popup) =>
          popup.getClientRects().length > 0 &&
          !popup.closest('[hidden], [inert], [aria-hidden="true"]'),
      );
      if (
        target.closest(
          'input, textarea, select, [contenteditable]:not([contenteditable="false"])',
        ) ||
        openPopup
      )
        return;
      const dayButton = target.closest<HTMLElement>('[data-schedule-day]');
      if (!dayButton && !target.closest('[data-schedule-week]')) return;
      const action = scheduleNavigation(
        event,
        dayButton ? 'day' : 'week',
        dayButton?.dataset.scheduleDay ?? view.day,
        view.week,
      );
      if (!action) return;
      event.preventDefault();
      const controls = dayButton?.closest('[data-schedule-days]');
      flushSync(() => {
        if (action.type === 'week') view.selectWeek(action.value);
        else view.selectDay(action.value);
      });
      controls
        ?.querySelector<HTMLButtonElement>(`[data-schedule-day="${view.day}"]`)
        ?.focus({ preventScroll: true });
    };
    window.addEventListener('keydown', navigate);
    return () => window.removeEventListener('keydown', navigate);
  }, [view, links]);

  const readingMine = scheduleView === 'mine' && !links.opening;
  // Search and lesson links still need to recognise every selected source.
  // Dormant rows provide identity only and never enter a comparison.
  const selectedRows = useMemo(() => {
    if (!readingMine) return source.schedules;
    const active = new Map(
      source.schedules.map((row) => [scheduleKey(row.selection), row]),
    );
    return groups.map(
      (selection) => active.get(scheduleKey(selection)) ?? { selection },
    );
  }, [groups, source.schedules, readingMine]);
  const platoonDay =
    vucOnly && scheduleView !== 'week' && groups.length === 1 && !links.opening;
  const beside =
    !mobile && scheduleView === 'list' && !!mySchedule && groups.length > 2;
  const plan =
    groups.length &&
    !vucOnly &&
    !links.opening &&
    !links.error &&
    source.schedules.length ? (
      <PlanBar
        rows={source.schedules}
        groups={groups}
        day={day}
        minimum={minimum}
        setMinimum={setMinimum}
        personal={personalGroup}
        focus={
          board
            ? generalWeek && mobile
              ? Math.min(3, shown.visible.length)
              : shown.visible.length
            : undefined
        }
        openDay={(date, key) => {
          if (key && !shown.visible.some((row) => scheduleKey(row) === key)) {
            setColumns({
              ...columns,
              folded: columns.folded.filter((k) => k !== key),
            });
            const target = groups.find((g) => scheduleKey(g) === key);
            if (target)
              setHiddenKinds((prev) =>
                prev.filter((kind) => kind !== selectionKind(target)),
              );
          }
          openDay(date, key);
        }}
        add={() => manageSchedules('')}
      />
    ) : null;
  const summary = (
    <ComparisonSummary
      schedules={source.schedules}
      hiddenKinds={hiddenKinds}
      day={day}
      mode={mode}
      loading={busy}
      placeholder={links.opening}
      inline={!!inlineComparison}
      listResult={listResult}
      mine={groups.length > 2 ? mySchedule : undefined}
      beside={beside}
      colors={colors}
    />
  );
  return (
    <Theme
      appearance={theme}
      lang="ru"
      className="campus-theme min-h-svh bg-u-canvas text-u-ink"
      tokens={{ '--u-font': 'var(--font-sans)' }}
    >
      <ResourceProvider onAdd={addSchedule} schedules={selectedRows}>
        <a
          className="fixed top-2 left-2 z-[200] -translate-y-[160%] rounded-u-control bg-u-accent p-2.5 text-u-accent-ink focus:translate-y-0"
          href="#comparison"
        >
          Перейти к расписанию
        </a>
        <div
          className="app-shell mx-auto max-w-[1440px] px-6 pt-2 compact:px-3 compact:pt-1"
          data-board={!!groups.length || links.opening || undefined}
          data-reading={readingMine || scheduleView === 'list' || undefined}
        >
          <HelpDialog hideTrigger open={helpOpen} onOpenChange={setHelpOpen} />
          <SiteHeader
            vucOnly={vucOnly}
            dates={
              platoonDay ? (
                <VucDayNav
                  view={view}
                  row={source.schedules[0]}
                  onToday={selectToday}
                />
              ) : (
                (!!groups.length || links.opening) && (
                  <MobileDayNav
                    vucOnly={vucOnly}
                    view={view}
                    opening={false}
                    showDays={false}
                    onToday={selectToday}
                  />
                )
              )
            }
            viewControl={
              (groups.length > 0 || links.opening) && (
                <ScheduleViewPicker
                  personal={canReadPersonal}
                  value={scheduleView}
                  onChange={selectFormat}
                  disabled={links.opening}
                />
              )
            }
            settingsControl={
              <>
                {!!groups.length && !links.error && (
                  <>
                    <button
                      type="button"
                      className="board-find header-share"
                      disabled={links.sharing || links.opening}
                      aria-label={'Скопировать сравнение · ' + groups.length}
                      title={'Скопировать сравнение · ' + groups.length}
                      onClick={links.copy}
                    >
                      <Icon name="copy" size={17} />
                    </button>
                    <button
                      className="add-group board-find"
                      type="button"
                      ref={addGroupRef}
                      onClick={() => manageSchedules('')}
                      aria-label="Расписания"
                      title="Найти или изменить расписания"
                    >
                      <Icon name="search" size={19} />
                    </button>
                  </>
                )}
                <DisplaySettings
                  theme={theme}
                  onToggleTheme={toggleTheme}
                  onHelp={() => setHelpOpen(true)}
                  list={scheduleView === 'list'}
                  foldFriends={vucOnly ? undefined : foldFriends}
                  onFoldFriends={setFoldFriends}
                  orderedLanes={orderedLanes}
                  onOrderedLanes={toggleOrderedLanes}
                  expandedWeek={generalWeek ? expandedWeek : undefined}
                  onExpandedWeek={setExpandedWeek}
                  vimHotkeys={vimHotkeys}
                  onVimHotkeys={toggleVimHotkeys}
                  layers={layers}
                  onLayers={setLayers}
                  hiddenKinds={hiddenKinds}
                  onHiddenKinds={setHiddenKinds}
                  spotlightLabel={spotlightLabel}
                  onClearSpotlight={() => setSpotlightGroupIds([])}
                />
              </>
            }
          />
          <main>
            {links.manual && (
              <div className="manual-share flex flex-wrap items-center gap-2 border-t border-[var(--u-line-soft)] px-4 py-3 text-xs">
                <label htmlFor="share-link">Ссылка на сравнение</label>
                <Input
                  id="share-link"
                  className="min-w-0 flex-[1_1_220px]"
                  readOnly
                  value={links.manual}
                  onFocus={(event) => event.currentTarget.select()}
                />
                <Button variant="secondary" onClick={links.copyManual}>
                  Копировать
                </Button>
              </div>
            )}

            {temporary && !links.opening && !links.error && (
              <div className="pin-return" role="status">
                Открыто по ссылке <a href="/">К своему</a>
                {!!groups.length && (
                  <button onClick={adopt}>Сохранить набор</button>
                )}
              </div>
            )}
            {undo && !orderOpen && (
              <div className="pin-return" role="status">
                Откреплено <button onClick={undo}>Вернуть</button>
                <button
                  aria-label="Скрыть уведомление"
                  onClick={() => setReleased(undefined)}
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            )}
            {pwa.offline && (
              <p className="my-2 text-xs text-u-muted" role="status">
                Нет сети. Доступны сохранённые расписания.
              </p>
            )}
            <h1 className="sr-only">
              {vucOnly
                ? 'Сравнение расписаний ВУЦ'
                : 'Сравнение расписаний ОмГТУ'}
            </h1>
            {links.error ? (
              <Card.Root
                id="comparison"
                className="grid min-h-[200px] justify-items-start gap-5 p-7"
                aria-live="polite"
              >
                <Alert.Root tone="danger">
                  <Alert.Title>Не удалось открыть сравнение</Alert.Title>
                  <Alert.Description>{links.error}</Alert.Description>
                </Alert.Root>
                {links.canRetryOpening && (
                  <Button onClick={links.retryOpening}>
                    Повторить открытие
                  </Button>
                )}
                <Button
                  render={<a href="/" aria-label="Открыть своё расписание" />}
                >
                  Открыть своё расписание
                </Button>
              </Card.Root>
            ) : (
              <>
                <Card.Root
                  id="comparison"
                  className="comparison overflow-clip compact:-mx-3 compact:rounded-none compact:border-x-0"
                  role="region"
                  aria-label="Сравнение расписаний"
                  aria-busy={busy}
                >
                  <GroupPicker
                    vucOnly={vucOnly}
                    hiddenKinds={hiddenKinds}
                    week={week}
                    selected={groups}
                    onAdd={(selection) =>
                      fromSearch(() => addSchedule(selection))
                    }
                    returnFocus={addGroupRef}
                    open={orderOpen}
                    onOpenChange={setOrderOpen}
                    colors={colors}
                    query={query}
                    setQuery={setQuery}
                    columns={
                      board
                        ? {
                            pin: shown.pinned && scheduleKey(shown.pinned),
                            visible: shown.visible.map(scheduleKey),
                            dock: (key) => change({ type: 'pin', key }),
                            toggle: (key) => change({ type: 'toggle', key }),
                            onUnpin: unpin,
                            undo,
                          }
                        : undefined
                    }
                    onReorder={(groups) =>
                      fromSearch(() => view.reorder(groups))
                    }
                    onRemove={(key) => fromSearch(() => view.remove(key))}
                    focusScheduleKey={orderFocus}
                  >
                    {!board && plan}
                    {readingMine ? (
                      <PersonalWeek
                        view={view}
                        schedules={source.schedules}
                        colors={colors}
                        subgroupCatalog={subgroupCatalog}
                        personalGroup={personalGroup}
                        onCompare={setPersonalFriend}
                        onPersonal={togglePersonalGroup}
                        onToday={selectToday}
                        onSearch={() => manageSchedules('')}
                      />
                    ) : board ? null : groups.length ||
                      links.opening ||
                      vucOnly ? (
                      <ComparisonToolbar
                        showAll={lanes.active ? !lanes.compact : undefined}
                        personalToggle={canFocusWeek}
                        laneAction={lanes.action}
                        companionKey={lanes.focus ? companionKey : undefined}
                        onCompare={
                          canFocusWeek && groups.length > 2
                            ? (key) => {
                                lanes.reset();
                                setCompanion(
                                  lanes.focus && key === companionKey
                                    ? ''
                                    : key,
                                );
                                setPersonalWeek(true);
                              }
                            : undefined
                        }
                        onToggleAll={() => {
                          if (lanes.compact || canFocusWeek) {
                            lanes.reset();
                            setPersonalWeek(!lanes.compact);
                            if (lanes.compact) setCompanion('');
                          } else {
                            lanes.collapse(
                              groups.some(
                                (g) =>
                                  scheduleKey(g) === personalGroup &&
                                  !hiddenKinds.includes(selectionKind(g)),
                              )
                                ? personalGroup
                                : spotlightIds[0],
                            );
                          }
                        }}
                        view={view}
                        schedules={source.schedules}
                        hiddenKinds={hiddenKinds}
                        subgroupCatalog={subgroupCatalog}
                        colors={colors}
                        opening={links.opening}
                        personalGroup={personalGroup}
                        onPersonalGroup={togglePersonalGroup}
                        onOrder={manageSchedules}
                        onReveal={
                          scheduleView === 'day'
                            ? (key) =>
                                dayCalendarRef.current?.revealSchedule(key)
                            : undefined
                        }
                        spotlightIds={spotlightIds}
                        onRemove={view.remove}
                        onClearSpotlights={() => setSpotlightGroupIds([])}
                        hasSpotlights={spotlightGroupIds.length > 0}
                        onSpotlight={spotlight}
                        addGroupRef={addGroupRef}
                      />
                    ) : null}
                    {readingMine ? null : groups.length || links.opening ? (
                      <>
                        {!board && !platoonDay && scheduleView !== 'week' && (
                          <MobileDayNav
                            vucOnly={vucOnly}
                            view={view}
                            opening={links.opening}
                            showWeekControls={false}

                            onToday={selectToday}
                          />
                        )}
                        {!board && !mobile && !vucOnly && (
                          <ComparisonStatus
                            personalGroup={
                              scheduleView === 'week' &&
                              !hiddenKinds.includes('group')
                                ? personalGroup
                                : undefined
                            }
                            schedules={source.schedules}
                            day={day}
                            fetching={links.opening || source.fetching}
                          />
                        )}
                        {vucOnly && scheduleView !== 'list' && (
                          <CurrentLesson
                            schedules={source.schedules}
                            day={day}
                          />
                        )}
                        {board ? (
                          <WeekBoard
                            minimum={minimum}
                            plan={plan}
                            schedules={source.schedules}
                            colors={colors}
                            subgroupCatalog={subgroupCatalog}
                            week={week}
                            day={day}
                            onDay={selectWeekDate}
                            openDay={generalWeek ? openDay : undefined}
                            onUnpin={unpin}
                            dayReveal={dayReveal}
                            mobile={mobile}
                            layers={layers}
                            hiddenKinds={hiddenKinds}
                            loading={busy}
                            mode={mode}
                            summary={summary}
                            choice={columns}
                            onChoice={setColumns}
                            onReorder={view.reorder}
                            actions={{
                              personal: personalGroup,
                              spotlightIds,
                              onSpotlight: spotlight,
                              onManage: manageSchedules,
                              onPersonal: togglePersonalGroup,
                              onRemove: (key) => {
                                view.remove(key);
                                requestAnimationFrame(() =>
                                  addGroupRef.current?.focus({
                                    preventScroll: true,
                                  }),
                                );
                              },
                              onSubgroup: view.subgroup,
                            }}
                          />
                        ) : scheduleView === 'list' ? (
                          <div
                            className={
                              beside
                                ? 'grid items-start gap-3 min-[960px]:grid-cols-[minmax(0,1.7fr)_minmax(360px,1fr)]'
                                : 'contents'
                            }
                          >
                            <DayAgenda
                              schedules={source.schedules}
                              colors={colors}
                              subgroupCatalog={subgroupCatalog}
                              day={day}
                              loading={busy}
                              placeholder={links.opening}
                              spotlightIds={spotlightIds}
                              hiddenKinds={hiddenKinds}
                              personalGroup={
                                vucOnly ? undefined : personalGroup
                              }
                              foldFriends={foldFriends}
                              comparison={inlineComparison}
                            />
                            {beside && summary}
                          </div>
                        ) : scheduleView === 'day' ? (
                          <SourceDayCalendar
                            personalGroup={
                              groups.length === 1 ? undefined : personalGroup
                            }
                            ref={dayCalendarRef}
                            orderedLanes={orderedLanes}
                            vucOnly={vucOnly}
                            schedules={source.schedules}
                            colors={colors}
                            subgroupCatalog={subgroupCatalog}
                            day={day}
                            layers={layers}
                            loading={busy}
                            placeholder={links.opening}
                            spotlightIds={spotlightIds}
                            hiddenKinds={hiddenKinds}
                          />
                        ) : (
                          <Calendar
                            personalGroup={
                              groups.length === 1 ? undefined : personalGroup
                            }
                            companionKey={
                              lanes.focus ? companionKey : undefined
                            }
                            personalWeek={lanes.focus}
                            foldedKeys={lanes.folded}
                            hiddenWeek={lanes.hidden}
                            laneAction={lanes.action}
                            orderedLanes={orderedLanes}
                            vucOnly={vucOnly}
                            schedules={source.schedules}
                            colors={colors}
                            subgroupCatalog={subgroupCatalog}
                            week={week}
                            day={day}
                            layers={layers}
                            loading={busy}
                            placeholder={links.opening}
                            onDay={phoneWeek ? selectWeekDate : view.selectDay}
                            dayReveal={dayReveal}
                            compact={mobile}
                            spotlightIds={spotlightIds}
                            hiddenKinds={hiddenKinds}
                          />
                        )}
                        {groups.some((group) =>
                          hiddenKinds.includes(selectionKind(group)),
                        ) && (
                          <div
                            className="flex flex-wrap items-center justify-between gap-2 border-t border-u-line-soft px-3 py-1 text-xs text-u-muted"
                            role="status"
                          >
                            <span>
                              Часть карточек скрыта. Состав расчёта сохранён.
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="min-h-8 text-xs underline"
                              onClick={() => setHiddenKinds([])}
                            >
                              Показать всё
                            </Button>
                          </div>
                        )}
                        {!board && !beside && !platoonDay && summary}
                        <VucSources schedules={source.schedules} />
                        {(board || mobile || vucOnly) && (
                          <ComparisonStatus
                            schedules={source.schedules}
                            day={day}
                            fetching={links.opening || source.fetching}
                          />
                        )}
                      </>
                    ) : vucOnly ? (
                      <VucCatalogue
                        onAdd={(selection) => {
                          addSchedule(selection);
                          setOrderFocus('');
                        }}
                      />
                    ) : (
                      <div className="welcome flex min-h-[340px] items-center justify-center gap-10 px-6 py-9 compact:min-h-[380px] compact:flex-col compact:gap-4 compact:px-[15px] compact:py-6 compact:text-center">
                        <img
                          className="h-[210px] w-[190px] shrink-0 object-contain compact:h-[145px] compact:w-[135px]"
                          src="/assets/mascot-m2-thinking-v1.webp"
                          width="190"
                          height="210"
                          alt="Робот ждёт расписание"
                        />
                        <div>
                          <h2 className="mb-3 text-[28px] font-bold tracking-[-1px] compact:text-2xl">
                            Расписание ОмГТУ
                          </h2>
                          <p className="mb-5 text-[15px] leading-relaxed text-u-muted compact:mb-[15px] compact:text-[13px]">
                            Начни со своей группы, преподавателя или аудитории.
                            <br />
                            Добавь группу друга, чтобы увидеть общее время.
                          </p>
                          <div className="welcome-find">
                            <input
                              type="search"
                              autoComplete="off"
                              placeholder="Группа, преподаватель, аудитория"
                              aria-label="Найти расписание"
                              value={orderOpen ? query : ''}
                              onChange={(event) =>
                                manageSchedules('', event.target.value)
                              }
                            />
                            <button
                              type="button"
                              className="add-group"
                              ref={addGroupRef}
                              onClick={() => manageSchedules('')}
                              aria-label="Открыть поиск"
                            >
                              <Icon name="search" size={19} />
                            </button>
                          </div>
                          <a
                            href="/vuc"
                            className="inline-flex min-h-11 items-center text-sm underline underline-offset-2"
                          >
                            Расписания ВУЦ →
                          </a>
                          <button
                            className="example-button mt-3.5 block cursor-pointer border-0 bg-transparent p-0 text-xs text-u-muted underline underline-offset-4 compact:mx-auto"
                            onClick={view.example}
                          >
                            Посмотреть ИВТ-241 и ИВТ-242{' '}
                            <span aria-hidden="true">→</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </GroupPicker>
                </Card.Root>
              </>
            )}
          </main>
          <footer className="app-footer my-4 flex flex-wrap items-center justify-between gap-x-3 text-[11px] text-u-muted compact:text-[10px]">
            <ReleaseNotesDialog />
            <a
              className="inline-flex items-center gap-[5px] no-underline hover:underline"
              href={vucOnly ? 'https://vuc.omgtu.ru' : 'https://rasp.omgtu.ru'}
              target="_blank"
              rel="noreferrer"
            >
              {vucOnly ? 'Сайт ВУЦ' : 'Источник расписания'}{' '}
              <Icon name="external" size={13} />
            </a>
          </footer>
        </div>
        <Toast.Viewport
          aria-label="Уведомления"
          closeLabel="Закрыть уведомление"
        />
      </ResourceProvider>
    </Theme>
  );
}
