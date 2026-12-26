import './ui/fonts.css';
import './ui/style.css';
import { createRenderer } from './render/index.ts';
import { createAudio } from './audio/index.ts';
import { createUi } from './ui/index.ts';
import { drawPicture } from './art/index.ts';
import { clearOldGame, loadSave } from './save/save.ts';
import { registerServiceWorker } from './ui/sw-register.ts';
import { Game } from './game/game.ts';
import { installDebug } from './game/debug.ts';

async function boot(): Promise<void> {
  clearOldGame();
  registerServiceWorker();
  const stage = document.getElementById('stage') as HTMLCanvasElement;
  const uiRoot = document.getElementById('ui') as HTMLElement;
  const save = loadSave();
  const renderer = createRenderer();
  const audio = createAudio();
  // canvas text needs the fonts to be there already
  const faces = ['40px Modak', "40px 'Bagel Fat One'", "600 20px 'Bricolage Grotesque'", "800 20px 'Bricolage Grotesque'"];
  await Promise.race([Promise.all(faces.map((f) => document.fonts.load(f))), new Promise((ok) => setTimeout(ok, 2500))]).catch(() => undefined);
  await renderer.init(stage, save.host);
  const game = new Game(stage, save, { renderer, audio, ui: createUi(), uiRoot, picture: drawPicture });
  if (new URLSearchParams(location.search).get('debug') === '1') installDebug(game, renderer, audio);
  document.documentElement.classList.add('ready');
  game.run();
}
void boot();
