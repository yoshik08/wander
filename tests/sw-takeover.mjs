// Does a returning player of the old game see the new one? One real browser profile, one address, three deploys.
//   node tests/sw-takeover.mjs            builds the current source and the old game (branch meadow), then checks
//   node tests/sw-takeover.mjs <dist>     uses a build that already exists
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { browserOptions, chromium, ROOT } from '../scripts/lib.mjs';

const TMP = mkdtempSync(path.join(tmpdir(), 'mouthfeel-sw-'));
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', json: 'application/json', png: 'image/png', woff2: 'font/woff2' };
let failed = 0;
function check(ok, what, extra = '') {
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${what}${ok || !extra ? '' : `  (${extra})`}`);
  if (!ok) failed++;
}

/** Behaves like GitHub Pages: serves under /wander/, and lets browsers keep everything, index.html included, for ten minutes. */
function serve(dir, port) {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = p.startsWith('/wander/') ? path.join(dir, p.slice(8)) : '';
    if (file && existsSync(file) && statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!file || !file.startsWith(dir) || !existsSync(file)) {
      res.writeHead(p.startsWith('/wander/') || p !== '/other/' ? 404 : 200, { 'content-type': 'text/html' });
      return res.end('nothing here');
    }
    const body = readFileSync(file);
    const etag = `"${createHash('sha1').update(body).digest('hex')}"`;
    const head = { 'cache-control': 'max-age=600', etag, 'content-type': TYPES[path.extname(file).slice(1)] ?? 'application/octet-stream' };
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, head);
      return res.end();
    }
    res.writeHead(200, head);
    res.end(body);
  });
  return new Promise((ok, no) => {
    server.once('error', no);
    server.listen(port, '127.0.0.1', () => ok({ port: server.address().port, close: () => new Promise((done) => (server.close(done), server.closeAllConnections())) }));
  });
}

function buildOld() {
  const src = path.join(TMP, 'old');
  mkdirSync(src);
  const ref = ['meadow', 'origin/meadow'].find((r) => {
    try {
      execFileSync('git', ['rev-parse', '--verify', '--quiet', `${r}^{commit}`], { cwd: ROOT, stdio: 'ignore' });
      return true;
    } catch {
      return false;
    }
  });
  if (!ref) throw new Error('No branch meadow here. Run: git fetch origin meadow:meadow');
  const tar = execFileSync('git', ['archive', ref], { cwd: ROOT, maxBuffer: 1 << 28 });
  execFileSync('tar', ['-x', '-C', src], { input: tar });
  const run = (cmd, args) => execFileSync(cmd, args, { cwd: src, stdio: ['ignore', 'ignore', 'inherit'], shell: process.platform === 'win32' });
  run('npm', ['ci', '--no-audit', '--no-fund', '--loglevel=error']);
  run('npx', ['vite', 'build', '--logLevel', 'error']);
  return path.join(src, 'dist');
}
function buildNew() {
  const out = path.join(TMP, 'new');
  execFileSync('npx', ['vite', 'build', '--logLevel', 'error', '--outDir', out, '--emptyOutDir'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], shell: process.platform === 'win32' });
  return out;
}
/** The same game with another script hash and a mark in it, as the next deploy would have. */
function nextDeploy(from, n) {
  const dir = path.join(TMP, `new${n}`);
  cpSync(from, dir, { recursive: true });
  const page = path.join(dir, 'index.html');
  let html = readFileSync(page, 'utf8');
  const js = readdirSync(path.join(dir, 'assets')).find((f) => f.endsWith('.js') && html.includes(f));
  const renamed = js.replace(/-[\w-]{8}\.js$/, `-Deploy0${n}.js`);
  renameSync(path.join(dir, 'assets', js), path.join(dir, 'assets', renamed));
  writeFileSync(path.join(dir, 'assets', renamed), `window.__DEPLOY__=${n};\n` + readFileSync(path.join(dir, 'assets', renamed), 'utf8'));
  html = html.replaceAll(js, renamed);
  writeFileSync(page, html);
  return { dir, gone: js, here: renamed };
}

const ready = (page) => page.waitForFunction(() => document.title === 'MOUTHFEEL' && document.documentElement.classList.contains('ready'), null, { timeout: 60000 });
const cachesOf = (page) => page.evaluate(async () => Object.fromEntries(await Promise.all((await caches.keys()).map(async (n) => [n, (await (await caches.open(n)).keys()).map((r) => new URL(r.url).pathname)]))));
/** The worker keeps files in the background; wait until the page and its script are in. */
const stocked = (page, script) =>
  page.waitForFunction(async (s) => {
    const c = await caches.open('mouthfeel-v1');
    const has = (await c.keys()).map((r) => new URL(r.url).pathname);
    return has.includes('/wander/') && has.some((x) => x.endsWith(s));
  }, script, { timeout: 30000, polling: 200 });
const scriptOf = (dir) => readFileSync(path.join(dir, 'index.html'), 'utf8').match(/assets\/([\w.-]+\.js)/)[1];

let context;
let server;
try {
  console.log('building');
  const old = buildOld();
  const fresh = process.argv[2] ? path.resolve(process.argv[2]) : buildNew();

  // ---------------------------------------------------------------- 1. a player of the old game
  server = await serve(old, 0);
  const port = server.port;
  const url = `http://127.0.0.1:${port}/wander/`;
  // A tiny window on purpose. The old page never asks for a new worker itself (register() with a known address does
  // nothing), so the takeover waits for the browser's own check, which Chrome makes once a page has gone quiet. A software
  // renderer drawing the old game at full size never goes quiet, and the check then comes after a minute instead of seconds.
  context = await chromium.launchPersistentContext(path.join(TMP, 'profile'), { ...browserOptions(), viewport: { width: 160, height: 120 } });
  const titles = [];
  const problems = [];
  const watched = async () => {
    const p = context.pages()[0] ?? (await context.newPage());
    await p.exposeFunction('__title', (t) => titles.push(t));
    await p.addInitScript(() => document.addEventListener('DOMContentLoaded', () => window.__title(document.title)));
    p.on('pageerror', (e) => titles.at(-1) === 'MOUTHFEEL' && problems.push(e.message));
    return p;
  };
  let page = await watched();

  console.log('the old game');
  await page.goto(url);
  await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 30000 });
  await page.goto(url); // once more, so that everything comes out of its cache
  await page.waitForTimeout(800);
  await page.evaluate(async () => {
    localStorage.setItem('meadow_save_data', '{"old":true}');
    localStorage.setItem('other_app', 'keep me');
    await new Promise((ok, no) => {
      const r = indexedDB.open('meadow_db');
      r.onupgradeneeded = () => r.result.createObjectStore('saves');
      r.onsuccess = () => (r.result.close(), ok());
      r.onerror = no;
    });
    await (await caches.open('other-app-v1')).put('/other/', new Response('not ours'));
  });
  const before = await cachesOf(page);
  check((await page.title()) === 'MEADOW' && 'meadow-cache-v1' in before, 'its worker controls the page and its cache is full', JSON.stringify(before));
  // Nobody comes back within the same second. The browser is closed in between, so the old worker is asleep, as it is for a real player.
  await context.close();
  await server.close();

  // ---------------------------------------------------------------- 2. the new game is deployed at the same address
  console.log('the first deploy of the new game');
  server = await serve(fresh, port);
  context = await chromium.launchPersistentContext(path.join(TMP, 'profile'), { ...browserOptions(), viewport: { width: 160, height: 120 } });
  page = await watched();
  titles.length = problems.length = 0;
  const t0 = Date.now();
  await page.goto(url).catch(() => undefined); // the worker may cut this load short with its own
  // How long it takes is Chrome's business: it looks for a new worker once the page has gone quiet, and after a minute at the latest. The old
  // game never stops drawing, so on a real graphics card it is that minute (measured 2026-12-26, Chromium 161: 60 s, three times out of three).
  // Nothing we deploy can shorten it. The limit here used to be 20 s, a guess that only held while a software renderer was drawing.
  // Wait outside the page. Asking it over and over keeps it busy, and Chrome only looks for a new worker once a page has gone quiet.
  while (!titles.includes('MOUTHFEEL') && Date.now() - t0 < 90000) await new Promise((ok) => setTimeout(ok, 100));
  const took = (Date.now() - t0) / 1000;
  await ready(page).catch(() => undefined);
  check((await page.title()) === 'MOUTHFEEL' && took < 90, `the new game takes over during the first visit, without a reload by hand (${took.toFixed(1)} s)`, titles.join(' > '));
  check(titles[0] === 'MEADOW', 'that visit really began in the old cache', titles.join(' > '));
  await page.waitForTimeout(2500);
  check(titles.filter((t) => t === 'MOUTHFEEL').length === 1, 'the page was replaced once, no loop', titles.join(' > '));
  await stocked(page, scriptOf(fresh));
  const after = await cachesOf(page);
  check(!Object.keys(after).some((n) => n.startsWith('meadow')), 'the old cache is gone', Object.keys(after).join());
  check(Object.keys(after).filter((n) => n !== 'other-app-v1').join() === 'mouthfeel-v1', 'only the new cache exists for this address', Object.keys(after).join());
  check('other-app-v1' in after, 'a cache of another project on the same origin is left alone');
  const left = await page.evaluate(async () => ({ ls: localStorage.getItem('meadow_save_data'), other: localStorage.getItem('other_app'), dbs: (await indexedDB.databases()).map((d) => d.name) }));
  check(left.ls === null, "localStorage 'meadow_save_data' is gone");
  check(!left.dbs.includes('meadow_db'), "IndexedDB 'meadow_db' is gone", left.dbs.join());
  check(left.other === 'keep me', 'other keys in localStorage are untouched');
  check(problems.length === 0, 'no page errors', problems.join(' | '));
  await server.close();

  // ---------------------------------------------------------------- 3. every later deploy shows on the very next visit
  console.log('the next deploy');
  const second = nextDeploy(fresh, 2);
  server = await serve(second.dir, port);
  titles.length = 0;
  await page.goto(url);
  await ready(page);
  check((await page.evaluate(() => window.__DEPLOY__)) === 2, 'the very next visit runs the newest version');
  await stocked(page, second.here);
  await page.waitForTimeout(500);
  const kept = (await cachesOf(page))['mouthfeel-v1'];
  check(!kept.some((f) => f.endsWith(second.gone)), 'files of the earlier build are pruned', kept.join(' '));
  check(titles.length === 1, 'an ordinary deploy does not reload the page', titles.join(' > '));
  await page.goto(url + '?perf=1');
  await ready(page);
  await server.close();

  console.log('offline');
  await page.goto(url);
  await ready(page);
  check((await page.evaluate(() => window.__DEPLOY__)) === 2, 'the newest version still loads with the server gone');
  await context.close();

  // ---------------------------------------------------------------- 4. somebody who saw the old game exactly once
  // Its page is in the cache but its script is not, and the script is no longer on the server.
  console.log('a one-time visitor of the old game');
  server = await serve(old, port);
  context = await chromium.launchPersistentContext(path.join(TMP, 'profile1'), { ...browserOptions(), viewport: { width: 160, height: 120 } });
  const once = context.pages()[0] ?? (await context.newPage());
  await once.goto(url);
  await once.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 30000 });
  await once.goto('about:blank');
  await server.close();
  const cdp = await context.newCDPSession(once);
  await cdp.send('Network.clearBrowserCache'); // more than ten minutes have passed
  server = await serve(fresh, port);
  await once.goto(url).catch(() => undefined);
  await ready(once).catch(() => undefined);
  check((await once.title()) === 'MOUTHFEEL', 'gets the new game on the first visit too');
  await context.close();
  await server.close();

  // ---------------------------------------------------------------- 5. somebody new, one visit, then a tunnel
  console.log('a new player');
  server = await serve(fresh, port);
  context = await chromium.launchPersistentContext(path.join(TMP, 'profile2'), { ...browserOptions(), viewport: { width: 390, height: 844 } });
  const guest = context.pages()[0] ?? (await context.newPage());
  const lost = [];
  await guest.goto(url);
  await ready(guest);
  await stocked(guest, scriptOf(fresh));
  await guest.goto('about:blank');
  await server.close();
  server = null;
  guest.on('requestfailed', (r) => lost.push(new URL(r.url()).pathname));
  guest.on('pageerror', (e) => lost.push(e.message));
  await guest.goto(url);
  await ready(guest);
  const fonts = await guest.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').length);
  check(fonts >= 4, 'one visit is enough to play offline, fonts included', `${fonts} fonts`);
  check(!lost.some((x) => x.includes('/assets/')), 'no hashed file is missing offline', lost.join(' '));
} catch (e) {
  failed++;
  console.error(' FAIL ', e);
} finally {
  await context?.close().catch(() => undefined);
  await server?.close().catch(() => undefined);
  rmSync(TMP, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
console.log(failed ? `\n${failed} failed` : '\nall good');
process.exit(failed ? 1 : 0);
