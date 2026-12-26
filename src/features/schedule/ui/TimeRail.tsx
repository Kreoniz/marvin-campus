import { timeLabel } from '../../../lib/dates.ts';

interface Props {
  start: number;
  end: number;
  scale: number;
  height: number;
  ticks: number[];
  minute?: number;
  nextStart?: number;
  dayView?: boolean;
}

export default function TimeRail({
  start,
  end,
  scale,
  height,
  ticks,
  minute,
  nextStart,
  dayView = false,
}: Props) {
  const offset = (time: number) => (time - start) * scale;
  const hours = Array.from(
    { length: (end - start) / 60 + 1 },
    (_, i) => start + i * 60,
  );
  return (
    <div
      className={`time-rail sticky left-0 bg-u-surface text-[10px] tabular-nums ${dayView ? 'z-[5] h-full w-11 border-r border-u-line-soft' : 'z-[4]'}`}
    >
      {ticks.map((tick) => (
        <time
          key={tick}
          className={`absolute right-1 leading-3 font-bold ${tick === nextStart ? 'text-u-accent-text' : ''}`}
          style={{ top: offset(tick) }}
        >
          {timeLabel(tick)}
        </time>
      ))}
      {hours.map((hour) => {
        if (
          (minute !== undefined && Math.abs(hour - minute) * scale < 15) ||
          ticks.some((tick) => Math.abs((hour - tick) * scale - 6) < 15)
        )
          return null;
        return (
          <span
            key={hour}
            className="absolute right-1.5 leading-none text-u-muted"
            style={{
              top: offset(hour),
              translate:
                hour === start ? '0 2px' : hour === end ? '0 -100%' : '0 -50%',
            }}
          >
            {dayView ? (
              timeLabel(hour)
            ) : (
              <>
                <span className="compact:sr-only">{timeLabel(hour)}</span>
                <span className="hidden compact:inline" aria-hidden="true">
                  {String(hour / 60).padStart(2, '0')}
                </span>
              </>
            )}
          </span>
        );
      })}
      {minute !== undefined && (
        <time
          aria-label={`Сейчас в Омске ${timeLabel(minute)}`}
          className="absolute left-0 w-full -translate-y-1/2 rounded-r bg-u-accent text-center leading-4 font-bold text-u-accent-ink"
          style={{ top: Math.max(8, Math.min(height - 8, offset(minute))) }}
        >
          {timeLabel(minute)}
        </time>
      )}
    </div>
  );
}
