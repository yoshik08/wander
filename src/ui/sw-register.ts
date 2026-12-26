/**
 * The worker does the clever part (see public/sw.js). Production only: in development it would keep old modules alive.
 * updateViaCache 'none' means the worker itself is never served from the browser's own cache.
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const base = import.meta.env.BASE_URL;
  const go = (): void => {
    navigator.serviceWorker.register(`${base}sw.js`, { scope: base, updateViaCache: 'none' }).catch(() => undefined);
  };
  // after the page has what it needs, so that the first visit is not slowed down
  if (document.readyState === 'complete') go();
  else window.addEventListener('load', go, { once: true });
}
