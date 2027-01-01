/* Coming to the island, leaving it, and going to the pages of the app that belong to the game. */
import { $ } from './base.js';
import { checkFleet, levelOfApp, readCards } from './cards.js';
import { leaveFlight } from './flight.js';
import { comeHome, dropPresents, shareMine, visitFriend } from './guest.js';
import { level } from './level.js';
import { tick } from './loop.js';
import { now } from './now.js';
import { host } from './page.js';
import { closeSheet, draw, panel, up } from './panels.js';
import { game, save, write } from './saved.js';
import { comeBack, start } from './start.js';

/* When the island was last looked at: after that, a new day may have begun. */
let leftAt = 0;
let ready = null,
  onLeave = () => {},
  writing = 0;

/* A level won in the sky is one more extension here: real experience is what makes the island grow. */
function growWithLevel() {
  const n = levelOfApp();
  if (!(n > (game.app || 0))) return;
  game.pts += game.app === undefined ? Math.min(6, n) : n - game.app;
  game.app = n;
  save();
}
function run() {
  if (now.running) return;
  now.running = true;
  now.tPrev = performance.now();
  requestAnimationFrame(tick);
  clearInterval(writing);
  writing = setInterval(write, 4000);
  if (!now.mute) now.audio?.resume();
}
function pause() {
  leftAt = Date.now();
  now.running = false;
  clearInterval(writing);
  write();
  now.audio?.suspend();
  shareMine();
}
document.addEventListener('visibilitychange', () => {
  if (host.hidden) return;
  if (document.hidden) {
    leftAt = Date.now();
    now.audio?.suspend();
    write();
  } else {
    if (!now.mute && now.running) now.audio?.resume();
    if (leftAt) comeBack(leftAt);
  }
});
/** Shows the island. left: called when the player goes back to the app; friend: whose island to visit at once. */
export async function open(left, friend) {
  now.sentBy = friend || null;
  onLeave = left;
  host.hidden = false;
  readCards(game.fleet || []);
  ready ||= start();
  if (!(await ready)) {
    ready = null;
    return;
  }
  if (!now.guest) {
    checkFleet();
    growWithLevel();
    dropPresents();
    if (leftAt) comeBack(leftAt);
  }
  level();
  if (now.sheet) draw();
  if (!host.hidden) run();
  if (friend) visitFriend(friend);
}
/* The visit asked for from the page of a friend ends there. */
now.visitOver = (why) => {
  const friend = now.sentBy;
  now.sentBy = null;
  if (friend) leave({ friend, why });
  return !!friend;
};
/** request: page of the app to open instead of the sky. */
export function leave(request) {
  if (now.sheet) closeSheet();
  pause();
  host.hidden = true;
  onLeave(request);
}
/** Back key: one level up, then asks before leaving; pressed again there, it leaves. */
export function back() {
  if (host.hidden) return false;
  /* A reward to choose stays there until it is chosen. */
  if (now.mustChoose) return true;
  if (!$('gift').hidden) $('gift').hidden = true;
  else if (now.sheet === 'quit') leave();
  else if (now.sheet) up() || closeSheet();
  else if (now.flight) leaveFlight();
  else if (now.view === 'hall' || now.view === 'above') $('out').click();
  else if (now.guest) comeHome();
  else panel('quit');
  return true;
}
$('quit').onclick = () => leave();
