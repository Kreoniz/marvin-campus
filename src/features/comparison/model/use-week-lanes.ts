import { useMemo, useState } from 'react';
import { scheduleKey, selectionKind } from '../../../lib/schedule-ref.ts';
import type { Selection, ScheduleKind } from '../../../lib/types.ts';

export interface LaneAction {
  hidden: boolean;
  folded: boolean;
  toggleHidden?: () => void;
  toggleFold?: () => void;
}

type Overrides = { hidden: string[]; folded: string[] };
const empty: string[] = [];

export function useWeekLanes(
  groups: Selection[],
  hiddenKinds: ScheduleKind[],
  enabled: boolean,
  personal: boolean,
  primary: string,
  companion?: string,
) {
  const visible = useMemo(
    () =>
      groups
        .filter((s) => !hiddenKinds.includes(selectionKind(s)))
        .map(scheduleKey),
    [groups, hiddenKinds],
  );
  // Temporary layout belongs to the same selection, including after a reorder.
  const scope = [...visible].sort().join(',');
  const [override, setOverride] = useState<
    (Overrides & { scope: string }) | null
  >(null);
  if (override && override.scope !== scope) setOverride(null);
  const active =
    enabled &&
    visible.length > 1 &&
    !groups.some((s) => selectionKind(s) === 'vuc');
  const manual = active && override?.scope === scope ? override : null;
  const focus = active && personal && !manual;
  const hidden = manual?.hidden ?? empty;
  const folded = manual?.folded ?? empty;
  const collapsed = focus
    ? visible.filter((k) => k !== primary && k !== companion)
    : folded;
  const open = visible.filter(
    (k) => !hidden.includes(k) && !collapsed.includes(k),
  );
  function action(key: string): LaneAction | undefined {
    if (!active || !visible.includes(key)) return;
    const isHidden = hidden.includes(key);
    const isFolded = collapsed.includes(key);
    const last = open.length === 1 && open[0] === key;
    return {
      hidden: isHidden,
      folded: isFolded,
      toggleHidden: last
        ? undefined
        : () =>
            setOverride({
              scope,
              hidden: isHidden
                ? hidden.filter((k) => k !== key)
                : [...hidden, key],
              folded: collapsed.filter((k) => k !== key),
            }),
      toggleFold:
        isHidden || last
          ? undefined
          : () =>
              setOverride({
                scope,
                hidden,
                folded: isFolded
                  ? collapsed.filter((k) => k !== key)
                  : [...collapsed, key],
              }),
    };
  }
  return {
    active,
    focus,
    hidden,
    folded,
    action,
    compact: focus || hidden.length > 0 || folded.length > 0,
    reset: () => setOverride(null),
    collapse: (preferred?: string) => {
      const first =
        preferred && visible.includes(preferred) ? preferred : visible[0];
      setOverride({
        scope,
        hidden: [],
        folded: visible.filter((k) => k !== first),
      });
    },
  };
}
