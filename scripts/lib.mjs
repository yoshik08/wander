// Shared by verify, capture and the end-to-end tests: production preview server on a free port, headless browser, bots in the page.
import { build, preview } from 'vite';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Playwright decides where its browsers live while it is being imported, so on Windows this has to be set first.
if (process.platform === 'win32') process.env.PLAYWRIGHT_BROWSERS_PATH ??= '0';
export const { chromium } = await import('playwright-core');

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
    return { headless: true, channel: 'chromium', args: [...args, '--enable-gpu', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=d3d11'] };
  }
  return { headless: true, executablePath: exe, args: [...args, '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] };
}
export const launch = () => chromium.launch(browserOptions());

export const DESKTOP = { name: 'desktop', viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, hasTouch: false, isMobile: false };
export const PHONE = { name: 'phone', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };

/** Any renderer that draws on the CPU. Its frame rate says nothing about a real machine. */
export const isSoftware = (gpu) => /swiftshader|llvmpipe|software|basic render|softpipe|2d stub/i.test(gpu);
export const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** Opens the game with every page error collected into page.problems. extra: context options, plus init: [functions to run before boot]. */
export async function openGame(browser, url, device, query = '?debug=1', extra = {}) {
  const { name, ...ctxOpts } = device;
  const { init = [], ...more } = extra;
  const context = await browser.newContext({ ...ctxOpts, ...more });
  const page = await context.newPage();
  for (const f of init) await page.addInitScript(f);
  page.problems = [];
  page.on('pageerror', (e) => page.problems.push(`pageerror: ${e.message}`));
  page.on('crash', () => page.problems.push('the page crashed'));
  page.on('console', (m) => {
    if (m.type() === 'error') page.problems.push(`console.error: ${m.text()} ${m.location().url ?? ''}`.trim());
  });
  await page.goto(url + query, { waitUntil: 'load' });
  try {
    await page.waitForFunction(() => document.documentElement.classList.contains('ready') && window.__GAME_DEBUG__, null, { timeout: 45000 });
  } catch {
    throw new Error('the game did not boot: ' + (page.problems.join(' | ') || 'no error, no .ready'));
  }
  return page;
}

const bundles = new Map();
/** Bundles a TypeScript file from the repo and hands it to the page as window[name]. */
export async function injectModule(page, file, name) {
  if (!bundles.has(file)) {
    bundles.set(file, build({
      root: ROOT, configFile: false, logLevel: 'error', publicDir: false,
      build: { write: false, minify: false, lib: { entry: path.join(ROOT, file), formats: ['iife'], name } },
    }).then((out) => (Array.isArray(out) ? out[0] : out).output[0].code));
  }
  await page.evaluate(`${await bundles.get(file)};window.${name}=${name};`);
}
/** Puts the bots into the page as window.__BOTS__. They play by dispatching real pointer events. */
export const injectBots = (page) => injectModule(page, 'tests/page-driver.ts', '__BOTS__');
/** Bots plus everything the checks need: canvas reader, chaos, flash meter. window.__KIT__ */
export const injectKit = (page) => injectModule(page, 'tests/page-kit.ts', '__KIT__');
