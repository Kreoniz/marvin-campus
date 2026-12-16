import { queryOptions } from '@tanstack/react-query';
import { loadWeek, RequestError } from './api.ts';
import {
  CACHE_RETENTION,
  activeSnapshotRefreshDelay,
  scheduleKey as groupQueryKey,
  snapshotStaleTime,
} from './cache-policy.ts';
import { isGroup } from './schedule-ref.ts';
import { loadResourceWeek, loadVucWeek } from '../features/resources/api.ts';
import type { ScheduleData, Selection, Snapshot } from './types.ts';

function mayRecheck({ state }: { state: { error: Error | null } }) {
  return !(
    state.error instanceof RequestError && state.error.retryAt > Date.now()
  );
}

export function selectionWeekOptions(
  selection: Selection,
  week: string,
  date?: string,
) {
  const queryKey = isGroup(selection)
    ? groupQueryKey(selection.id, week)
    : selection.kind === 'vuc'
      ? date
        ? (['vuc-day', selection.id, date] as const)
        : (['vuc-week', selection.id, week] as const)
      : (['resource-week', selection.kind, selection.id, week] as const);
  return queryOptions({
    queryKey,
    queryFn: ({ signal }): Promise<Snapshot<ScheduleData>> =>
      isGroup(selection)
        ? loadWeek(selection.id, week, signal)
        : selection.kind === 'vuc'
          ? loadVucWeek(selection, week, signal, date)
          : loadResourceWeek(selection, week, signal),
    staleTime: (query) =>
      snapshotStaleTime(query.state.data, week, query.state.dataUpdatedAt),
    refetchInterval: (query) =>
      globalThis.navigator?.onLine === false
        ? false
        : activeSnapshotRefreshDelay(query.state, week, Date.now()),
    refetchOnWindowFocus: mayRecheck,
    refetchOnReconnect: mayRecheck,
    gcTime: CACHE_RETENTION,
    retry: false,
    networkMode: isGroup(selection) ? 'offlineFirst' : 'always',
  });
}
