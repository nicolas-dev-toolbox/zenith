import * as O from './things.js';
import { $, toast } from './base.js';
import { cut, leaveHall, player, switchView } from './character.js';
import { happened } from './goals.js';
import { button, svg } from './icons.js';
import { level } from './level.js';
import { pic, shown } from './models.js';
import { EXPO } from './museum.js';
import { now } from './now.js';
import { can, closeSheet, cost, howTo, keepY, panel, pay } from './panels.js';
import { settle, sync } from './placed.js';
import { openGround } from './places.js';
import { plantAll } from './plants.js';
import { game, save } from './saved.js';
import { PANELS } from './sheets.js';
import { isInside, takeOut } from './shelter.js';
import { chime, playSound } from './sounds.js';
import { eye } from './stage.js';
import { thumbnail } from './thumbs.js';

/** A part is there, the machine still needs it, and there is enough metal. */
export const canFit = (k) => game.part[k] > 0 && (game.mus[k] || 0) < 5 && (game.mat.metal || 0) >= 2;
export function mount(k) {
  if (!(game.part[k] > 0) || game.mus[k] > 4) return;
  if ((game.mat.metal || 0) < 2) return toast('You need 2 metal to fit the part');
  game.mat.metal -= 2;
  game.part[k]--;
  const from = (game.mus[k] || 0) / 5;
  game.mus[k] = (game.mus[k] || 0) + 1;
  save();
  happened('mount');
  const t = game.things.find((t) => t.e === k),
    done = game.mus[k] > 4 && (game.xp += 40),
    end = () => {
      if (done) {
        chime(3);
        $('gift').innerHTML =
          `<div class="gc" style="--r:${O.RC[EXPO[k].r]}"><small>Restoration finished</small>${pic(k)}<b>${EXPO[k].n}</b><em>${EXPO[k].a}</em><p>${EXPO[k].t}</p><div class="gb"><button class="btn" data-g="ok">${t ? 'Admire it' : 'Display it'}</button></div></div>`;
        $('gift').hidden = false;
        $('gift').onclick = (e) => {
          if (!e.target.closest('button')) return;
          $('gift').hidden = true;
          if (!t) hang(k);
          level();
        };
      } else level();
    };
  if (t && !t.in && shown[k] && now.view !== 'hall') {
    closeSheet();
    eye.tx = t.x;
    eye.tz = t.z;
    if (!now.wasOrb) cut();
    eye.x = t.x;
    eye.z = t.z;
    eye.td = eye.d = Math.max(14, EXPO[k].e * 2.4);
    eye.tp = eye.pit = 0.28;
    eye.ty = eye.yaw = player.cy;
    now.sweep = {
      k,
      t,
      a: from,
      b: game.mus[k] / 5,
      u: 0,
      end,
    };
    playSound('craft');
  } else {
    toast(PHR('Part fitted: {0}', EXPO[k].q[game.mus[k] - 1]));
    playSound('craft');
    if (now.sheet) keepY();
    end();
  }
}
/* Displays without searching: a free stand, otherwise one is placed if the chest has it. */
export function hang(k) {
  /* Already has its stand, folded away in the museum. */
  if (isInside(k) && !now.spot) {
    if (now.view === 'hall') leaveHall();
    switchView('above');
    return present(k, takeOut(k));
  }
  let t =
    now.spot && game.things.includes(now.spot) ? now.spot : game.things.find((t) => t.k === 'pad' && !t.e && !t.in);
  if (!t) {
    now.current = k;
    return panel('stand');
  }
  for (const o of game.things) if (o.e === k) Object.assign(o, { e: null, in: 0 });
  t.e = k;
  t.in = 0;
  now.spot = null;
  settle(t);
  sync();
  plantAll();
  save();
  present(k, t);
}
function present(k, t) {
  closeSheet();
  eye.tx = t.x;
  eye.tz = t.z;
  eye.td = Math.max(30, EXPO[k].e * 2.8);
  eye.tp = 0.35;
  toast(PHR('{0} is on display', EXPO[k].n));
  happened('expo');
  level();
}
/* No free stand: the page says what it costs, makes it, and finds the place. */
PANELS.stand = () => {
  const k = now.current,
    owned = game.inv.pad > 0,
    ok = owned || can(O.T_.pad.f);
  return `<h2>${svg('museum')}${PHR('Display: {0}', EXPO[k].n)}</h2><div class="stn">${pic(k)}<span>${svg('add')}</span><img src="${thumbnail('pad')}" alt=""></div><p>It needs a stand of its own on the island. ${
    owned ? 'You have one in your chest.' : 'Here is what it takes:'
  }</p>${owned ? '' : `<div class="co">${cost(O.T_.pad.f)}</div>`}${
    ok
      ? `<div class="gb">${button('check', owned ? 'Put it there' : 'Make it and display', 'id="mst"')}</div><p class="nt">A good place is found for you. You can move it afterwards.</p>`
      : howTo('mats')
  }`;
};
export function makeStand() {
  const k = now.current,
    near = game.things.find((t) => t.k === 'museum') || player,
    at = openGround(near.x, near.z, Math.max(5, EXPO[k].e * 0.56));
  if (!at) return toast('The island is full: put an object away, or enlarge it');
  if (game.inv.pad > 0) game.inv.pad--;
  else if (can(O.T_.pad.f)) pay(O.T_.pad.f);
  else return;
  now.spot = { k: 'pad', l: 1, x: at[0], z: at[1], r: 0.6, c: 0, b: Date.now() };
  game.things.push(now.spot);
  if (now.view === 'hall') leaveHall();
  switchView('above');
  hang(k);
}
/* A large machine needs room: finds open ground, then levels it under the stand. */
