import { useSyncExternalStore } from 'react';
import {
  publicBodyText,
  publicDataTarget,
  validPublicBody,
} from './public-cache.js';

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface PwaState {
  installed: boolean;
  offline: boolean;
  install?: InstallPrompt;
  applyUpdate?: () => void;
}

const serverState: PwaState = {
  installed: false,
  offline: false,
};
let state = serverState;
let initialized = false;
const listeners = new Set<() => void>();

function announceCacheChange(path: string) {
  window.dispatchEvent(
    new CustomEvent('campus-public-cache-change', { detail: path }),
  );
}

function update(next: Partial<PwaState>) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePwa(): PwaState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => serverState,
  );
}

export function initPwa() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  update({
    installed:
      window.matchMedia('(display-mode: standalone)').matches ||
      !!(navigator as Navigator & { standalone?: boolean }).standalone,
    offline: !navigator.onLine,
  });
  window.addEventListener('online', () => update({ offline: false }));
  window.addEventListener('offline', () => update({ offline: true }));
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    update({ install: event as InstallPrompt });
  });
  window.addEventListener('appinstalled', () =>
    update({ installed: true, install: undefined }),
  );
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.addEventListener('message', (event) => {
    if (
      event.data?.type === 'CAMPUS_DATA_CHANGED' &&
      Array.isArray(event.data.paths)
    ) {
      for (const path of event.data.paths)
        if (typeof path === 'string') announceCacheChange(path);
    }
  });
  // The browser activates a prepared worker after the last old client closes.
  void navigator.serviceWorker
    .register('/sw.js', { updateViaCache: 'none' })
    .then((registration) => {
      const workers = navigator.serviceWorker;
      let controller = workers.controller;
      let requested = false;
      function syncUpdate() {
        const waiting = registration.waiting;
        if (
          controller &&
          workers.controller &&
          workers.controller !== controller
        ) {
          if (requested) location.reload();
          else update({ applyUpdate: () => location.reload() });
          return;
        }
        controller ??= workers.controller;
        if (!registration.active || !waiting || waiting.state !== 'installed') {
          if (state.applyUpdate) update({ applyUpdate: undefined });
          return;
        }
        update({
          applyUpdate: () => {
            if (
              registration.waiting !== waiting ||
              waiting.state !== 'installed'
            ) {
              syncUpdate();
              return;
            }
            requested = true;
            waiting.postMessage({ type: 'SKIP_WAITING' });
            update({ applyUpdate: undefined });
          },
        });
      }
      function watchInstall() {
        registration.installing?.addEventListener('statechange', syncUpdate);
        syncUpdate();
      }
      workers.addEventListener('controllerchange', syncUpdate);
      registration.addEventListener('updatefound', watchInstall);
      watchInstall();
      window.addEventListener(
        'online',
        () => void registration.update().catch(() => {}),
      );
    })
    .catch(() => {});
}

// Capture ownership before fetch. A first visit can gain a controller while
// awaiting the response. A controlled GET is already saved by the fetch event.
export function firstLoadCache() {
  const workers = globalThis.navigator?.serviceWorker;
  if (import.meta.env?.PROD && workers && !workers.controller)
    return cachePwaResponse;
}

function cachePwaResponse(path: string, body: unknown): Promise<boolean> {
  const target = publicDataTarget(new URL(path, location.origin));
  if (
    !target ||
    !validPublicBody(target, body) ||
    publicBodyText(body) === undefined
  )
    return Promise.resolve(false);
  return handoffPwaResponse(navigator.serviceWorker.ready, path, body).then(
    (saved) => {
      // Re-read the actual cache: an acknowledgement alone is not availability.
      const key = new URL(target.key);
      announceCacheChange(key.pathname + key.search);
      return saved;
    },
  );
}
// Keep the first response until registration is ready, as on the original
// uncontrolled-page path. Bound acknowledgement once an active worker exists;
// an older worker may not support it. Timeout is never a persistence promise.
export function handoffPwaResponse(
  ready: Promise<Pick<ServiceWorkerRegistration, 'active'>>,
  path: string,
  body: unknown,
  timeout = 5000,
): Promise<boolean> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let finished = false;
    const finish = (saved: boolean) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      channel.port1.close();
      channel.port2.close();
      resolve(saved);
    };
    channel.port1.onmessage = (event) => finish(event.data?.saved === true);
    void ready
      .then((registration) => {
        if (finished) return;
        if (!registration.active) {
          finish(false);
          return;
        }
        timer = setTimeout(() => finish(false), timeout);
        registration.active.postMessage({ type: 'CACHE_DATA', path, body }, [
          channel.port2,
        ]);
      })
      .catch(() => finish(false));
  });
}

export async function installPwa() {
  const prompt = state.install;
  if (!prompt) return;
  update({ install: undefined });
  await prompt.prompt();
  await prompt.userChoice;
}
