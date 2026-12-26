import { Dialog } from 'unlikely-ui/dialog';
import IconButton from '../../shared/ui/IconButton.tsx';
import PwaHelp from './PwaHelp.tsx';

export default function HelpDialog({
  open,
  onOpenChange,
  hideTrigger = false,
  returnFocus,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
  returnFocus?: () => HTMLElement | true;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {!hideTrigger && (
        <Dialog.Trigger
          render={<IconButton name="info" label="Как работает сравнение" />}
        />
      )}
      <Dialog.Content
        showCloseButton={false}
        className="help-dialog max-h-[calc(100dvh-40px)] overflow-auto text-base leading-[1.4] text-u-ink [&_summary]:font-semibold"
        finalFocus={returnFocus}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <Dialog.Title className="text-xl leading-7">
            Как пользоваться
          </Dialog.Title>
          <Dialog.Close
            render={<IconButton name="close" label="Закрыть справку" />}
          />
        </div>
        <Dialog.Description className="text-base leading-[1.4] text-u-ink">
          Добавь группы, преподавателей, аудитории или взводы ВУЦ. Для группы
          выбери подгруппу. Время — по Омску.
        </Dialog.Description>
        <dl className="my-3 space-y-2">
          <div>
            <dt className="inline font-bold">В вузе</dt>{' '}
            <dd className="inline">
              — янтарная линия: общее время от первой до последней очной пары.
            </dd>
          </div>
          <div>
            <dt className="inline font-bold">Общие окна</dt>{' '}
            <dd className="inline">
              — зелёные полосы: в это время ни у кого нет занятий.
            </dd>
          </div>
        </dl>
        <p className="my-3">
          В «Неделе» видны семь дней. Цвет полоски совпадает с названием
          расписания сверху. На телефоне первыми идут три расписания. «+» с
          числом открывает остальные расписания в это время. На компьютере
          наведи курсор на счётчик или перейди к нему клавишей Tab, чтобы
          увидеть остальные занятия. Нажми на счётчик, чтобы закрепить список,
          или Esc, чтобы закрыть его. Для сравнения по колонкам нажми «Открыть
          день» или выбери дату. Тире означает, что пар нет, «?» — что данные
          неполные.
        </p>
        <p className="my-3">
          У ближайшего общего окна выбери, сколько минут вам нужно. Учитывается
          оставшееся время перерыва. Кнопка рядом отправляет дату, омское время
          и ссылку. Значок копирования вверху копирует всё сравнение. Нажми «К
          своему», чтобы вернуться из полученной ссылки, или «Сохранить набор»,
          чтобы заменить свой выбор.
        </p>
        <p className="my-3">
          Добавь две группы или группу и преподавателя. Открой «Пересечения»,
          проверь даты семестра и нажми «Найти». Общая пара подтверждена
          источником. Пары в одно время могут проходить в разных местах. В
          режиме «У аудитории» видны перерывы до десяти минут у границ очной
          пары. Уточни у преподавателя, сможет ли он встретиться.
        </p>
        <p className="my-3">
          Перетащи расписание за точки в поиске или в календаре. С клавиатуры
          нажми Alt + ← или → на заголовке, Alt + ↑ или ↓ в «Колонках». Если
          поменять местами закреплённое расписание и другое, булавка снимется.
        </p>
        <p className="my-3">
          Открой «Колонки» и сними галочку, чтобы свернуть расписание. Оно
          останется в расчёте и в ссылке. Нажми на булавку, чтобы закрепить
          расписание слева. В «Дне» проведи по сетке в сторону, чтобы увидеть
          остальные колонки. Если все помещаются, так можно сменить день.
        </p>
        <p className="my-3">
          В меню «Ещё» есть «Подробная неделя с прокруткой». В «Моих парах»
          выбери свою группу и нажми «Сравнить», чтобы добавить друга.
        </p>
        <p className="my-3">
          Нажми на занятие, чтобы открыть подробности. В меню расписания можно
          включить подсветку пар. Нажми «Ещё» в этом меню, чтобы изменить набор
          расписаний или убрать одно из них. В настройках отображения можно
          скрыть слои или виды карточек. Часы отмечают сохранённые данные.
        </p>
        <details className="my-3">
          <summary className="min-h-9 cursor-pointer rounded-u-control py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-u-focus">
            Расчёты и источники
          </summary>
          <p className="mt-2">
            Присутствие включает перерывы между очными парами. Онлайн-пары
            занимают время, но не расширяют присутствие. Корпуса могут
            различаться.
          </p>
          <p className="mt-2">
            Для преподавателей учтены только учебные занятия. Аудитории
            показывают занятость и не участвуют в расчёте общих окон.
          </p>
          <p className="mt-2">
            ВУЦ — из документов за указанный период. Неизвестные даты и
            неоднозначные строки не считаются пустым расписанием.
          </p>
          <p className="mt-2">
            Кампус проверяет открытое расписание в фоне, когда истекает срок
            свежести. Для текущей недели ОмГТУ это 30 минут. Состав неполного
            сравнения указан рядом с результатом.
          </p>
        </details>
        <details className="my-3">
          <summary className="min-h-9 cursor-pointer rounded-u-control py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-u-focus">
            Клавиатура и Vim-шорткаты
          </summary>
          <p className="mt-2">
            На кнопках дней: ← → — день, Home / End — начало / конец недели,
            Page Up / Page Down — неделя. На выборе недели работают и ← →.
          </p>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 [&>dt]:font-mono [&>dt]:text-sm [&>dd]:m-0">
            <dt>h / l</dt>
            <dd>Предыдущий / следующий день</dd>
            <dt>Shift+h / l</dt>
            <dd>На неделю назад / вперёд</dd>
            <dt>j / k</dt>
            <dd>Прокрутка вниз / вверх</dd>
            <dt>gg / Shift+g</dt>
            <dd>Начало / конец календаря</dd>
            <dt>t</dt>
            <dd>Сегодня</dd>
            <dt>/</dt>
            <dd>Поиск расписания</dd>
            <dt>1 / 2 / 3</dt>
            <dd>День / неделя / список</dd>
            <dt>?</dt>
            <dd>Эта справка</dd>
          </dl>
          <p className="mt-2">
            Работают и в русской раскладке, вне ввода и открытых окон.
            Отключаются в настройках отображения.
          </p>
        </details>
        <details className="mt-3">
          <summary className="min-h-9 cursor-pointer rounded-u-control py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-u-focus">
            Приложение и офлайн
          </summary>
          <PwaHelp />
        </details>
      </Dialog.Content>
    </Dialog.Root>
  );
}
