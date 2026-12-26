// Shared by verify, capture and the end-to-end tests: production preview server on a free port, headless browser, bots in the page.
import { build, preview } from 'vite';
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export async function startServer(outDir) {
  // port 0: the system picks a free one, so parallel runs never collide
  const server = await preview({ root: ROOT, logLevel: 'error', build: outDir ? { outDir } : undefined, preview: { host: '127.0.0.1', port: 0, strictPort: false, open: false } });
  const a = server.httpServer.address();
  return { url: `http://127.0.0.1:${a.port}/wander/`, close: () => new Promise((ok) => server.httpServer.close(() => ok()) && server.httpServer.closeAllConnections?.()) };
}

export function browserOptions() {
  const exe = process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH) ? process.env.CHROME_PATH : undefined;
  const args = ['--autoplay-policy=user-gesture-required', '--js-flags=--expose-gc', '--enable-precise-memory-info', '--mute-audio'];
  if (process.platform === 'win32') {
    process.env.PLAYWRIGHT_BROWSERS_PATH ??= '0';
    return { headless: true, channel: 'chromium', args: [...args, '--enable-gpu', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=d3d11'] };
  }
  return { headless: true, executablePath: exe, args: [...args, '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] };
}
export const launch = () => chromium.launch(browserOptions());

export const DESKTOP = { name: 'desktop', viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, hasTouch: false, isMobile: false };
export const PHONE = { name: 'phone', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };

/** Opens the game with every page error collected into page.problems. */
export async function openGame(browser, url, device, query = '?debug=1', extra = {}) {
  const { name, ...ctxOpts } = device;
  const context = await browser.newContext({ ...ctxOpts, ...extra });
  const page = await context.newPage();
  page.problems = [];
  page.on('pageerror', (e) => page.problems.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') page.problems.push(`console.error: ${m.text()}`);
  });
  await page.goto(url + query, { waitUntil: 'load' });
  await page.waitForFunction(() => document.documentElement.classList.contains('ready') && window.__GAME_DEBUG__, null, { timeout: 30000 });
  return page;
}

let bundled = null;
/** Puts the bots into the page as window.__BOTS__. They play by dispatching real pointer events. */
export async function injectBots(page) {
  if (!bundled) {
    const out = await build({
      root: ROOT, configFile: false, logLevel: 'error',
      build: { write: false, minify: false, lib: { entry: path.join(ROOT, 'tests/page-driver.ts'), formats: ['iife'], name: '__BOTS__' } },
    });
    bundled = (Array.isArray(out) ? out[0] : out).output[0].code;
  }
  await page.evaluate(`${bundled};window.__BOTS__=__BOTS__;`);
}
