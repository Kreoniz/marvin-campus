export interface DayColumn {
  date: string;
  left: number;
  width: number;
}
export interface DayAnchor {
  date: string;
  offset: number;
}
const clamp = (value: number, max: number) => Math.max(0, Math.min(value, max));

export function dayAnchor(
  columns: DayColumn[],
  scroll: number,
  rail: number,
): DayAnchor | undefined {
  const edge = scroll + rail;
  const column =
    columns.find((item) => item.left + item.width > edge) ?? columns.at(-1);
  return (
    column && { date: column.date, offset: Math.max(0, edge - column.left) }
  );
}

export function restoreDayAnchor(
  columns: DayColumn[],
  anchor: DayAnchor | undefined,
  rail: number,
  max: number,
): number | undefined {
  const column = columns.find((item) => item.date === anchor?.date);
  return column && anchor
    ? clamp(
        column.left -
          rail +
          Math.min(anchor.offset, Math.max(0, column.width - 1)),
        max,
      )
    : undefined;
}

export function revealDay(
  column: DayColumn | undefined,
  scroll: number,
  viewport: number,
  rail: number,
  max: number,
  compact: boolean,
): number {
  if (!column) return clamp(scroll, max);
  const available = viewport - rail;
  // Centre a newly revealed date when its neighbours fit. Don't move a
  // date already in view, or force wide comparison days away from lane one.
  if (
    !compact &&
    available >= 3 * column.width &&
    (column.left < scroll + rail ||
      column.left + column.width > scroll + viewport)
  )
    return clamp(column.left - rail - (available - column.width) / 2, max);
  if (compact || column.width > available || column.left < scroll + rail)
    return clamp(column.left - rail, max);
  if (column.left + column.width > scroll + viewport)
    return clamp(column.left + column.width - viewport, max);
  return clamp(scroll, max);
}

// Two full days fit side by side for one group. Ignore the sliver at the
// leading edge after a fractional snap, and keep wide multi-lane days active.
export function leadingDay(
  columns: DayColumn[],
  scroll: number,
  rail: number,
  width: number,
) {
  const edge = scroll + rail;
  return columns.find(
    ({ left, width: span }) =>
      Math.min(left + span, scroll + width) - Math.max(left, edge) >=
      Math.min(width - rail, span) / 2,
  )?.date;
}
