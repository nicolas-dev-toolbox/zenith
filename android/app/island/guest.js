/* On the island of a friend: walking, looking, the hangar, a present. Nothing can be changed there, and mine is kept as it was. */
import * as O from './things.js';
import { $, escapeText, icon, toast } from './base.js';
import { readCards } from './cards.js';
import { fade, spotNear } from './character.js';
import { height } from './gfx.js';
import { button, svg } from './icons.js';
import { now } from './now.js';
import { closeSheet, panel } from './panels.js';
import { drops } from './parcels.js';
import { fresh, game, pack, refill, save, unpack, write } from './saved.js';
import { layLand, sharedIsland } from './share.js';
import { PANELS } from './sheets.js';
import { arrive } from './start.js';
import { thumbnail } from './thumbs.js';

now.guest = null;
let home = null;

/** Sent when I leave my island, at most every ten minutes, and only to those who follow me. */
export async function shareMine() {
  if (now.guest) return;
  try {
    await Friends.publishIsland(await sharedIsland());
  } catch (e) {
    console.warn('share', e);
  }
}
export async function visitFriend(p) {
  const friend = Friends.all().find((a) => a.p === p);
  if (now.guest) {
    now.sentBy = null;
    comeHome();
  }
  closeSheet();
  toast(PHR('On the way to {0}', friend.n));
  const o = await Friends.islandOf(p);
  if (!o) {
    /* Asked from the page of the friend: said there. */
    if (now.visitOver('none')) return;
    return toast(PHR('{0} has no island to visit yet', friend.n));
  }
  write();
  home = pack();
  fade();
  try {
    await layLand(o.land, o.wide);
    const { things, land, v, ...seen } = o;
    refill({ ...fresh(), ...seen, ob: 99, gift: 0, line: {}, dmg: {} });
    readCards(game.fleet);
    game.things = things
      .filter((t) => O.T_[t[0]])
      .map(([k, x, z, r, c, l, e, pk]) => ({
        k,
        x,
        z,
        r,
        c,
        l: Math.min(3, Math.max(1, l)),
        e: e || undefined,
        pk,
        b: 0,
      }));
    now.guest = { p, n: friend.n };
    arrive();
  } catch (e) {
    console.warn('visit', e);
    now.sentBy = null;
    comeHome();
    toast('This island cannot be shown for now');
  }
}
export function comeHome() {
  if (!home) return;
  closeSheet();
  fade();
  unpack(home);
  home = null;
  now.guest = null;
  arrive();
  now.visitOver?.();
}
/* Presents of my friends: each one waits near the player like a parcel. */
export function dropPresents() {
  for (const g of Friends.presents()) {
    Friends.opened(g);
    if (g.kind === 'like') {
      game.likes = (game.likes || 0) + 1;
      save();
      toast(PHR('{0} loves your island!', g.n));
      continue;
    }
    if (!O.T_[g.kind] && !O.MATS[g.kind]) continue;
    const [x, z] = spotNear(-8 + drops.length * 5, 40);
    drops.push({
      x,
      z,
      sx: x,
      sz: z,
      y: height(x, z),
      v: O.CITIES[0],
      c: 11,
      a: 0.3,
      land: 0,
      txt: PHR('A present from {0}', escapeText(g.n)),
      give: O.T_[g.kind] ? { mats: {}, item: g.kind } : { mats: { [g.kind]: g.count } },
    });
  }
}

PANELS.visits = () => {
  const all = Friends.all();
  return `<h2>${svg('friends')}Islands of my friends</h2>${
    all.length
      ? all
          .map(
            (a) =>
              `<div class="ch1"><span><b>${escapeText(a.n)}</b></span><div class="ac">${button('look', 'Visit', `data-vi="${a.p}"`)}${button('present', 'Offer', `data-of="${a.p}"`, 'alt')}</div></div>`,
          )
          .join('')
      : '<p>Add friends in the Friends tab: you will be able to walk on their island and give them presents.</p>'
  }<p class="nt">You can look at everything there and change nothing. Your friends can visit yours the same way.</p>`;
};
let to = null;
/* While visiting, the present comes from my own chest, not from the one of the friend. */
const chest = () => home || game;
PANELS.offer = () => {
  const friend = Friends.all().find((a) => a.p === to),
    mine = chest(),
    items = Object.keys(mine.inv).filter((k) => mine.inv[k] > 0 && O.T_[k]),
    mats = Object.keys(O.MATS).filter((k) => mine.mat[k] >= 3);
  if (!Friends.canOffer(to))
    return `<h2>${svg('present')}A present</h2><p>${PHR('You already gave something to {0} today. Come back tomorrow.', escapeText(friend.n))}</p>`;
  return `<h2>${svg('present')}${PHR('A present for {0}', escapeText(friend.n))}</h2><p>One a day. It leaves your chest, except the heart: that one costs nothing.</p><button class="go" data-pr="like">${svg('present')}<span><b>I love your island!</b><small>A word that goes straight to the heart</small></span>${svg('next')}</button><div class="gr">${mats
    .map(
      (k) =>
        `<button class="it" data-pr="${k}" style="--r:#c9c4b8">${icon(k)}<b>${O.MATS[k][0]}</b><small>3</small></button>`,
    )
    .join('')}${items
    .map(
      (k) =>
        `<button class="it" data-pr="${k}" style="--r:${O.RC[O.T_[k].r]}"><img src="${thumbnail(k)}" alt=""><b>${O.T_[k].n}</b><i>${mine.inv[k]}</i></button>`,
    )
    .join('')}</div>${mats.length || items.length ? '' : '<p class="nt">Your chest is empty for now.</p>'}`;
};
function give(kind) {
  if (kind === 'like') {
    if (Friends.offer(to, kind, 1)) toast('Your word is on its way');
    return closeSheet();
  }
  const mine = chest(),
    item = !O.MATS[kind];
  if (!Friends.offer(to, kind, item ? 1 : 3)) return;
  if (item) mine.inv[kind]--;
  else mine.mat[kind] -= 3;
  if (!home) save();
  closeSheet();
  toast('Your present is on its way');
}
/** Taps of these panels. true: it was one of them. */
export function guestClick(d) {
  if (d.vi) visitFriend(d.vi);
  else if (d.of) {
    to = d.of;
    panel('offer');
  } else if (d.pr) give(d.pr);
  else return false;
  return true;
}
$('gh').onclick = comeHome;
$('go').onclick = () => {
  to = now.guest.p;
  panel('offer');
};
