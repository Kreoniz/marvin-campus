import { useState } from 'react';
import { formatDay, monday, timeLabel } from '../../../lib/dates.ts';
import { selectionLabel } from '../../../lib/subgroups.ts';
import { viewURL } from '../../../lib/url.ts';
import type { Interval, Selection } from '../../../lib/types.ts';
import Icon from '../../../shared/ui/Icon.tsx';

export function hours({ start, end }: Interval) {
  return timeLabel(start) + '–' + timeLabel(end);
}

export default function ShareTime({
  groups,
  date,
  interval,
  description,
  saved,
  short = false,
}: {
  groups: Selection[];
  date: string;
  interval: Interval;
  description: string;
  saved: boolean;
  short?: boolean;
}) {
  const [copied, setCopied] = useState('');
  const [manual, setManual] = useState('');
  const text = [
    description,
    formatDay(date, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }) +
      ' · ' +
      hours(interval) +
      ' (Омск)',
    groups.map((g) => selectionLabel(g)).join(' + '),
    saved
      ? 'Сохранённые данные. Проверь изменения перед встречей.'
      : 'Сверь время с расписанием перед встречей.',
  ].join('\n');
  async function send() {
    const href = viewURL(
      { groups, week: monday(date), day: date, mode: 'free' },
      new URL(location.pathname, location.origin),
    ).href;
    if (navigator.share && matchMedia('(pointer:coarse)').matches) {
      try {
        await navigator.share({ text, url: href });
        return;
      } catch (e) {
        if (e instanceof Error && e.name === 'AbortError') return;
      }
    }
    const message = text + '\n' + href;
    try {
      await navigator.clipboard.writeText(message);
      setCopied(text);
    } catch {
      setManual(message);
    }
  }
  return (
    <>
      <button
        type="button"
        className="share-time"
        onClick={send}
        aria-label={copied === text ? 'Время скопировано' : 'Отправить время'}
        title="Дата, время по Омску, участники и ссылка на расписание"
      >
        <Icon name={copied === text ? 'tick' : 'copy'} size={15} />
        <span className={short ? 'short' : ''}>
          {copied === text ? 'Скопировано' : 'Отправить время'}
        </span>
      </button>
      {manual.startsWith(text) && (
        <textarea
          className="manual-time"
          readOnly
          aria-label="Скопируй время и ссылку"
          rows={4}
          onFocus={(e) => e.currentTarget.select()}
          value={manual}
        />
      )}
    </>
  );
}
