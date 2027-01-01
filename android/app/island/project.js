/* One project for the whole island, longer than a day: it waits as long as it takes. */
import { pick, toast } from './base.js';
import { now } from './now.js';
import { game, save } from './saved.js';

/* What counts, how many, and who asked for it. */
const PROJECTS = [
  ['fly', 10, 'Land well 10 times: the flying club is watching', 'Noah'],
  ['back', 6, 'Bring back 6 aircraft from a city', 'Mado'],
  ['wood', 30, 'Shake 30 trees to rebuild the pier', 'Sami'],
  ['balloon', 20, 'Catch 20 balloons for the festival', 'Ines'],
  ['stone', 24, 'Break 24 rocks to repair the paths', 'Sami'],
  ['ring', 50, 'Fly through 50 rings', 'Noah'],
  ['mission', 4, 'Help 4 people in flight', 'Mado'],
];
/* Number of the week, beginning on a Monday. */
const week = () => Math.floor((Date.now() / 864e5 + 3) / 7);
/** Each morning: a new week brings a new project, once the last one is done. */
export function newProject() {
  if (game.ob < 9 || (game.wk && (!game.wk.ok || game.wk.w === week()))) return;
  const before = game.wk?.p,
    able = PROJECTS.map((_, i) => i).filter((i) => i !== before && (i || game.fleet.length));
  game.wk = { w: week(), p: pick(able), n: 0 };
}
export function advance(k) {
  const a = game.wk;
  if (!a || a.ok || now.guest) return;
  const [what, many, , who] = PROJECTS[a.p];
  if (what !== k) return;
  a.n++;
  if (a.n >= many) {
    a.ok = 1;
    /* The reward is offered as soon as everything is calm. */
    game.owe = [PHR('{0} thanks you', who), 'The project of the week is done', 2.5];
  } else if (a.n === Math.ceil(many / 2)) toast('The project of the week is half done');
  save();
}
export function projectHtml() {
  const a = game.wk;
  if (!a) return '';
  const [, many, text, who] = PROJECTS[a.p];
  return `<h3>Project of the week <small>${who}</small></h3><div class="mi ${a.ok ? 'ok' : ''}"><i>${a.ok ? '✓' : ''}</i><span>${text}</span><b>${Math.min(a.n, many)}/${many}</b></div><div class="trk"><i style="width:${Math.min(100, (a.n / many) * 100)}%"></i></div><p class="nt">${a.ok ? 'Done! Another one comes on Monday.' : 'No hurry: it stays until it is done.'}</p>`;
}
