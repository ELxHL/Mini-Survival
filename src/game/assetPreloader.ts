import { ARENA_ASSET_URLS, LOBBY_ASSET_URLS, MAP_ASSET_URLS } from './assetManifest';

const decodedSet = new Set<string>();
const inflight = new Map<string, Promise<void>>();

/**
 * Fetch and decode a single external image into memory so it paints instantaneously without flicker.
 * Safe on weak networks: silently ignores transient failures so retries remain possible.
 */
function warmImage(url: string): Promise<void> {
  if (decodedSet.has(url)) return Promise.resolve();
  const pending = inflight.get(url);
  if (pending) return pending;

  const task = new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';

    const finish = (ok: boolean) => {
      if (ok) decodedSet.add(url);
      inflight.delete(url);
      resolve();
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(() => finish(true), () => finish(true));
      } else {
        finish(true);
      }
    };
    img.onerror = () => finish(false);
    img.src = url;
  });

  inflight.set(url, task);
  return task;
}

/** Preload a prioritized list of URLs with gentle concurrency to avoid saturating mobile networks. */
export async function preloadAssetBatch(urls: readonly string[], concurrency = 4): Promise<void> {
  const queue = [...urls];
  const workers = Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
    while (queue.length > 0) {
      const next = queue.shift();
      if (next) await warmImage(next);
    }
  });
  await Promise.all(workers);
}

/**
 * Register the Cache-First Service Worker so all external WebP assets stay available offline.
 */
export function registerAssetServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  window.addEventListener(
    'load',
    () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Ignore registration errors in restricted iframe or HTTP dev contexts
      });
    },
    { once: true },
  );
}

/**
 * Kick off non-blocking background preloading right after boot:
 * Lobby first -> Map & UI plates -> Arena & environment props.
 */
export function startProgressiveAssetPreload(): void {
  if (typeof window === 'undefined') return;
  void preloadAssetBatch(LOBBY_ASSET_URLS, 4).then(() => {
    const loadNext = () => {
      void preloadAssetBatch(MAP_ASSET_URLS, 3).then(() => {
        void preloadAssetBatch(ARENA_ASSET_URLS, 3);
      });
    };
    if ('requestIdleCallback' in window) {
      (window as unknown as { requestIdleCallback: (cb: () => void) => void }).requestIdleCallback(loadNext);
    } else {
      globalThis.setTimeout(loadNext, 250);
    }
  });
}
