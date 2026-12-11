import { Button } from 'unlikely-ui/button';
import { Input } from 'unlikely-ui/input';
import { Popover } from 'unlikely-ui/popover';
import type { GroupSchedule } from '../../../lib/types.ts';
import { supportsPersonalWeek } from '../../schedule/model/week-layout.ts';
import { scheduleKey } from '../../../lib/schedule-ref.ts';
import { compareDay, comparisonIssue } from '../../../lib/domain.ts';
import { personalLessons } from '../../../lib/current-lesson.ts';
import { useMinuteClock } from '../../../lib/use-minute-clock.ts';
import { timeLabel } from '../../../lib/dates.ts';
import { scheduleLabels } from '../../../lib/selection-labels.ts';
import type { ComparisonLinks } from '../model/use-comparison.ts';
import IconButton from '../../../shared/ui/IconButton.tsx';
import Icon from '../../../shared/ui/Icon.tsx';
import VucScheduleNotes from '../../resources/VucScheduleNotes.tsx';

const checkedLabel = (value: string) =>
  new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Asia/Omsk',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
export default function ComparisonStatus({
  personalGroup,
  schedules,
  day,
  fetching,
  links,
}: {
  personalGroup?: string;
  schedules: GroupSchedule[];
  day?: string;
  fetching: boolean;
  links: ComparisonLinks;
}) {
  const label = scheduleLabels(schedules);
  const now = useMinuteClock();
  const personal =
    personalGroup && day
      ? personalLessons(schedules, personalGroup, [], day, now)
      : undefined;
  const live = schedules.filter(
    (schedule) => schedule.selection.kind !== 'vuc',
  );
  const documents = schedules.filter(
    (schedule) => schedule.selection.kind === 'vuc' && schedule.snapshot,
  );
  const checked = live
    .flatMap((g) =>
      g.snapshot && Number.isFinite(Date.parse(g.snapshot.checkedAt))
        ? [g.snapshot.checkedAt]
        : [],
    )
    .sort()[0];
  const imports = documents
    .flatMap((g) => {
      const value = g.snapshot?.data.importedAt;
      return value && Number.isFinite(Date.parse(value)) ? [value] : [];
    })
    .sort((a, b) => Date.parse(a) - Date.parse(b));
  const documentMessage = documents.length
    ? `ВУЦ · локальный документ · ${imports.length === documents.length ? `импорт${imports.length > 1 ? ' от' : ''} ${checkedLabel(imports[0])}` : 'время импорта неизвестно'} · актуальность сайта не проверена`
    : '';
  const saved = schedules.some(
    (g) => g.snapshot && (g.snapshot.stale || g.error),
  );
  const sharedBreak =
    personal &&
    day &&
    !saved &&
    supportsPersonalWeek(schedules.map((row) => row.selection)) &&
    schedules.every((row) => !comparisonIssue(row, day))
      ? compareDay(schedules, day).free.find(
          (range) =>
            range.start <= personal.minute && personal.minute < range.end,
        )
      : undefined;
  const missing = schedules.some((g) => !g.snapshot && !g.loading);
  const unresolved = schedules.some(
    (g) => comparisonIssue(g, day) === 'subgroup',
  );
  const commonCheck =
    checked &&
    schedules.every(
      (group) =>
        group.selection.kind !== 'vuc' &&
        group.snapshot &&
        !group.loading &&
        !group.error &&
        !group.snapshot.warning &&
        !group.snapshot.stale &&
        checkedLabel(group.snapshot.checkedAt) === checkedLabel(checked),
    );
  const liveSaved = live.some(
    (g) => g.snapshot && (g.snapshot.stale || g.error),
  );
  const limited = unresolved || missing || liveSaved;
  const liveMessage = fetching
    ? liveSaved
      ? 'Проверяем… · сохранённые данные'
      : !live.length && documents.length
        ? ''
        : checked
          ? 'Проверяем обновления…'
          : 'Загружаем расписания…'
    : unresolved
      ? 'Подгруппа не определена · расчёт ограничен'
      : missing
        ? 'Часть расписаний недоступна'
        : liveSaved
          ? `Сохранённые данные${checked ? ` · ${checkedLabel(checked)}` : ''}`
          : checked
            ? `Проверено ${checkedLabel(checked)}`
            : documentMessage
              ? ''
              : 'Расписание недоступно';
  const message = [liveMessage, documentMessage].filter(Boolean).join(' · ');
  return (
    <>
      <div className="data-status flex min-h-11 min-w-0 items-center justify-between gap-2 px-3.5 compact:pl-[9px]">
        <span
          className={`status-message flex min-w-0 items-start gap-1.5 py-1 text-[0.8125rem] leading-5 tabular-nums [&>svg]:mt-1 [&>svg]:shrink-0 ${limited ? 'font-semibold text-u-ink' : 'text-u-muted'}`}
          role="status"
          aria-atomic="true"
        >
          {saved && <Icon name="clock" size={13} />}
          <span
            className="min-w-0 wrap-break-word"
            title={`${message}. Омск, UTC+6.`}
          >
            {message}
            <span className="timezone font-normal whitespace-nowrap text-u-muted compact:hidden">
              {' '}
              · Омск, UTC+6
            </span>
          </span>
        </span>
        {sharedBreak && personal && (
          <span className="text-xs tabular-nums text-u-muted">
            Общее окно · ещё {sharedBreak.end - personal.minute} мин
          </span>
        )}
        {personal?.move && personal.next && (
          <span className="ml-auto min-w-0 truncate text-xs font-semibold tabular-nums text-u-selection-ink">
            {timeLabel(personal.next.start)} · {personal.move}
          </span>
        )}
        <div className="status-actions flex shrink-0 gap-0.5 compact:[&_.icon-button]:min-h-11 compact:[&_.icon-button]:min-w-11">
          <Popover.Root>
            <Popover.Trigger
              render={
                <IconButton
                  name="info"
                  label="Состояние данных расписания"
                  size={17}
                />
              }
            />
            <Popover.Content
              className="data-details max-h-[min(420px,calc(100dvh-32px))] w-[min(380px,calc(100vw-24px))] overflow-auto p-4 text-sm"
              positionerProps={{ sideOffset: 6 }}
            >
              <div className="mb-2 flex items-start justify-between gap-3">
                <Popover.Title className="m-0 pt-2 text-lg leading-6">
                  Данные расписания
                </Popover.Title>
                <Popover.Close
                  render={
                    <IconButton
                      name="close"
                      label="Закрыть состояние данных"
                      size={16}
                    />
                  }
                />
              </div>
              <p className="mb-3 text-xs leading-[18px] text-u-muted">
                {commonCheck ? `Проверено ${checkedLabel(checked)}. ` : ''}Омск,
                UTC+6.
                {saved &&
                  ' Сохранённые данные могут отличаться от текущего расписания.'}
                {
                  ' Офлайн доступна только сохранённая неделя до срока хранения. Браузер может удалить кеш; без сети он не обновляется.'
                }
              </p>
              <ul className="m-0 list-none divide-y divide-[var(--u-line-soft)] p-0">
                {schedules.map((group) => {
                  const snapshot = group.snapshot;
                  const warning = group.error ?? snapshot?.warning;
                  const unresolved = comparisonIssue(group, day) === 'subgroup';
                  const imported = group.selection.kind === 'vuc';
                  const importedAt =
                    snapshot?.data.importedAt &&
                    Number.isFinite(Date.parse(snapshot.data.importedAt))
                      ? snapshot.data.importedAt
                      : undefined;
                  const timestamp = snapshot
                    ? imported
                      ? (importedAt ?? snapshot.checkedAt)
                      : snapshot.checkedAt
                    : undefined;
                  const coverage = comparisonIssue(group, day) === 'coverage';
                  const state = group.loading
                    ? 'Загружаем…'
                    : coverage
                      ? 'Нет подтверждённых данных на день'
                      : unresolved
                        ? 'Не учтена в расчёте'
                        : snapshot
                          ? imported
                            ? 'Из документа'
                            : snapshot.stale || warning
                              ? 'Сохранено'
                              : 'Актуально'
                          : 'Недоступно';
                  return (
                    <li
                      key={scheduleKey(group.selection)}
                      className="group-data-status py-2.5"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <strong className="text-sm font-semibold">
                          {label(group.selection)}
                        </strong>
                        <span className="text-xs text-u-muted">{state}</span>
                      </div>
                      <p className="mt-1 text-xs leading-[18px] text-u-muted">
                        {group.offline?.status === 'available'
                          ? `Офлайн: неделя ${group.offline.week} сохранена, ${imported ? 'получено от сервера' : 'проверено'} ${checkedLabel(group.offline.checkedAt!)}. Доступна сейчас, не позднее ${checkedLabel(group.offline.usableUntil!)}.`
                          : group.offline?.status === 'expired'
                            ? 'Офлайн: срок сохранённой недели истёк. Подключись для загрузки.'
                            : group.offline?.status === 'unavailable'
                              ? 'Офлайн: не удалось прочитать хранилище устройства.'
                              : group.offline?.status === 'missing'
                                ? 'Офлайн: эта неделя не сохранена или удалена из кеша.'
                                : 'Офлайн: проверяем сохранение недели…'}
                      </p>
                      {unresolved && (
                        <p className="mt-1 text-xs leading-[18px] text-u-ink">
                          Не удалось определить подгруппу{' '}
                          {group.selection.subgroupNumber}. Известные занятия
                          показаны, но группа исключена из расчёта.
                        </p>
                      )}
                      {warning && (
                        <p className="mt-1 text-xs leading-[18px] text-u-muted">
                          {warning}
                        </p>
                      )}
                      {imported && (
                        <>
                          <p className="mt-1 text-xs leading-[18px] text-u-muted">
                            Локальный документ; актуальность сайта не
                            проверялась.
                          </p>
                          <VucScheduleNotes schedule={group} date={day} />
                        </>
                      )}
                      {!snapshot && !group.loading && !warning && (
                        <p className="mt-1 text-xs text-u-muted">
                          Нет сохранённых данных.
                        </p>
                      )}
                      {snapshot &&
                        timestamp &&
                        Number.isFinite(Date.parse(timestamp)) && (
                          <time
                            dateTime={timestamp}
                            title={new Intl.DateTimeFormat('ru-RU', {
                              timeZone: 'Asia/Omsk',
                              dateStyle: 'short',
                              timeStyle: 'medium',
                            }).format(new Date(timestamp))}
                            className={
                              commonCheck
                                ? 'sr-only'
                                : 'mt-1 block text-xs text-u-muted'
                            }
                          >
                            {imported
                              ? importedAt
                                ? 'Импортирован'
                                : 'Время импорта неизвестно · ответ сервера'
                              : 'Проверено'}{' '}
                            {checkedLabel(timestamp)}.
                          </time>
                        )}
                    </li>
                  );
                })}
              </ul>
            </Popover.Content>
          </Popover.Root>
          <IconButton
            label={
              links.sharing
                ? 'Копируем ссылку…'
                : 'Скопировать ссылку на сравнение'
            }
            disabled={links.sharing || links.opening}
            name="copy"
            size={17}
            onClick={links.copy}
          />
        </div>
      </div>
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
    </>
  );
}
