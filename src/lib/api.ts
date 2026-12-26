import type { Group, Snapshot, Week } from './types.ts';
import type { ViewState } from './url.ts';
import { firstLoadCache } from './pwa.ts';
import { publicDataTarget, validPublicBody } from './public-cache.js';

export class RequestError extends Error {
  readonly retryAt: number;

  constructor(message: string, response: Response, now = Date.now()) {
    super(message);
    const retryAfter = response.headers.get('Retry-After');
    this.retryAt =
      retryAfter && /^\d+$/.test(retryAfter)
        ? now + Number(retryAfter) * 1_000
        : Date.parse(retryAfter ?? '');
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const cache = firstLoadCache();
  const response = await fetch(path, options);
  let body: { error?: string };
  try {
    body = await response.json();
  } catch {
    throw new Error('Сервер вернул непонятный ответ. Попробуйте позже.');
  }
  if (!response.ok)
    throw new RequestError(
      body.error || 'Не удалось загрузить данные.',
      response,
    );
  const target = publicDataTarget(new URL(path, 'https://campus.example'));
  if (target?.week && !validPublicBody(target, body))
    throw new Error('Сервер вернул некорректное расписание группы.');
  if (!options.method || options.method === 'GET') void cache?.(path, body);
  return body as T;
}

function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  return request<T>(path, { signal });
}

export function readShare(id: string, signal?: AbortSignal) {
  return get<ViewState>(`/api/share/${id}`, signal);
}

export function searchGroups(term: string, signal?: AbortSignal) {
  return get<Snapshot<Group[]>>(
    `/api/groups?term=${encodeURIComponent(term)}`,
    signal,
  );
}

export function loadWeek(
  id: number,
  week: string,
  signal?: AbortSignal,
): Promise<Snapshot<Week>> {
  return get<Snapshot<Week>>(`/api/schedule/${id}?week=${week}`, signal);
}
