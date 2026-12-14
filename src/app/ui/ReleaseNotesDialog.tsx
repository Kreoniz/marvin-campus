import { Dialog } from 'unlikely-ui/dialog';
import { version } from '../../../package.json';
import IconButton from '../../shared/ui/IconButton.tsx';

const releases = [
  {
    version: '0.7.0',
    changes: [
      'На телефоне неделя открывается с обзором семи дней. Нажми на дату или проведи по расписанию в сторону. Если ты уже выбирал другой вид, он сохранится.',
      'Отметь свою группу и включи «Моя неделя». При сравнении трёх–пяти групп в меню друга выбери «Показать рядом с моей». Нажми на цветную полосу, чтобы узнать предмет и аудиторию.',
      'В списке дня видно, куда идти после текущей пары. Время начала у одновременных занятий указано один раз.',
      'Сохранённое расписание появляется сразу, даже если остальные группы ещё загружаются.',
    ],
  },
  {
    version: '0.6.0',
    changes: [
      'В списке дня аудитория видна рядом с названием пары. Нажатие на название показывает преподавателя и другие подробности.',
      'Отметь свою группу в меню расписания. Кампус выделит твою следующую пару даже при сравнении с другом.',
      'Общее время в вузе и свободные окна видны прямо в списке занятий.',
    ],
  },
  {
    version: '0.5.0',
    changes: [
      'Кампус готовит новую версию в фоне. Она откроется после закрытия последнего окна со старой версией.',
      'На телефоне по умолчанию открывается список дня с занятиями выбранного взвода ВУЦ. На десктопе под неделей видна короткая сводка.',
      'Общие окна видны в сводке. Зелёную полосу на шкале можно включить в настройках отображения.',
      'После добавления расписания строка остаётся на месте и помечается «Добавлено». Типы расписаний в поиске обозначены буквами.',
    ],
  },
  {
    version: '0.4.0',
    changes: [
      'Сохранённые пары видны сразу, пока загружаются другие расписания.',
      'Открытый календарь проверяет данные в фоне. При смене аудитории или времени той же пары клавиатурный фокус сохраняется.',
      'История изменений доступна внизу страницы.',
    ],
  },
  {
    version: '0.3.3',
    changes: [
      'На мобильном общие окна подписаны прямо на шкале. Ссылки различают одноимённые группы, а выбор сохраняет точную подгруппу.',
    ],
  },
  {
    version: '0.3.2',
    changes: [
      'Шрифт Onest работает и офлайн. Справку и статус расписания стало проще читать.',
    ],
  },
  {
    version: '0.3.1',
    changes: [
      'В меню расписания появился переход к его занятиям на шкале дня. Даты в недельном обзоре теперь в одной строке над календарём.',
    ],
  },
  {
    version: '0.3.0',
    changes: [
      'Расписания преподавателей, аудиторий и ВУЦ стали доступны офлайн для ранее открытых недель. Кампус запоминает выбранный вид календаря.',
    ],
  },
  {
    version: '0.2.3',
    changes: ['На телефоне шапка остаётся видимой при прокрутке.'],
  },
  {
    version: '0.2.2',
    changes: ['Подсветка расписаний сохраняется между открытиями Кампуса.'],
  },
  {
    version: '0.2.1',
    changes: ['Обновлены компоненты интерфейса, включая диалоги.'],
  },
  {
    version: '0.2.0',
    changes: [
      'Группы, преподавателей, аудитории и взводы ВУЦ можно добавлять в один календарь через общий поиск.',
    ],
  },
];

export default function ReleaseNotesDialog() {
  return (
    <Dialog.Root>
      <Dialog.Trigger className="min-h-11 cursor-pointer rounded-u-control border-0 bg-transparent p-0 text-inherit hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-u-focus">
        Что нового · {version}
      </Dialog.Trigger>
      <Dialog.Content
        showCloseButton={false}
        className="max-h-[calc(100dvh-40px)] overflow-auto text-base leading-[1.4] text-u-ink"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <Dialog.Title className="text-xl leading-7">Что нового</Dialog.Title>
          <Dialog.Close
            render={
              <IconButton name="close" label="Закрыть историю изменений" />
            }
          />
        </div>
        <Dialog.Description className="sr-only">
          История изменений Кампуса от новых версий к старым.
        </Dialog.Description>
        <ol className="m-0 list-none divide-y divide-[var(--u-line-soft)] p-0">
          {releases.map((release) => (
            <li className="py-3" key={release.version}>
              <h3 className="m-0 text-base font-semibold tabular-nums">
                {release.version}
              </h3>
              <ul className="mt-1 mb-0 list-disc space-y-1 pl-5 text-sm">
                {release.changes.map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Dialog.Content>
    </Dialog.Root>
  );
}
