import type { QueryClient } from '@tanstack/react-query';
import { RequestError } from '../../../lib/api.ts';
import { preferredSnapshot } from '../../../lib/cache-policy.ts';
import { readSavedScheduleState } from '../../../lib/saved-schedules.ts';
import { selectionWeekOptions } from '../../../lib/schedule-queries.ts';
import type { GroupSchedule, Selection } from '../../../lib/types.ts';

export interface PlannerWeek {
  week: string;
  rows: GroupSchedule[];
  retryAt: number;
}

// Reuse the timetable's in-flight requests and the same expiry rules. A stop
// prevents the next pair of requests without cancelling other calendar readers.
export async function plannerWeek(
  client: QueryClient,
  pair: Selection[],
  week: string,
): Promise<PlannerWeek> {
  let retryAt = 0;
  const rows = await Promise.all(
    pair.map(async (selection) => {
      const options = selectionWeekOptions(selection, week);
      const cached = client.getQueryState(options.queryKey);
      let error = cached?.error;
      let memory = cached?.data;
      if (
        !(error instanceof RequestError && error.retryAt > Date.now()) &&
        navigator.onLine !== false
      ) {
        try {
          memory = await client.fetchQuery(options);
          error = null;
        } catch (e) {
          error = e instanceof Error ? e : new Error('Нет данных');
        }
      }
      if (error instanceof RequestError && error.retryAt > Date.now())
        retryAt = Math.max(retryAt, error.retryAt);
      const stored = await readSavedScheduleState(selection, week);
      const snapshot = preferredSnapshot(
        memory,
        stored.snapshot,
        week,
        Date.now(),
      );
      return {
        selection,
        snapshot,
        error:
          error?.message ||
          (navigator.onLine === false ? 'Нет сети' : undefined),
      };
    }),
  );
  return { week, rows, retryAt };
}
