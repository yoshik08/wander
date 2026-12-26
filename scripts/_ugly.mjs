import { startServer, launch, openGame, injectBots, PHONE, DESKTOP } from './lib.mjs';
const srv = await startServer(); const b = await launch();
try {
  for (const dev of [PHONE, DESKTOP]) {
    const p = await openGame(b, srv.url, dev); await injectBots(p);
    await p.evaluate(() => { __GAME_DEBUG__.setSeed(5); __BOTS__.playFast('skilled', 5, 40); __GAME_DEBUG__.draw(); });
    await p.screenshot({ path: process.argv[2] + '/ugly-' + dev.name + '.png' });
    console.log(dev.name, await p.evaluate(() => [__GAME_DEBUG__.mode, __GAME_DEBUG__.sim.score, __GAME_DEBUG__.sim.time]), p.problems);
  }
} finally { await b.close(); await srv.close(); }
