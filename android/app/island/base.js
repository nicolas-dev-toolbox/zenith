import { now } from './now.js';
import { root } from './page.js';

export const $ = (i) => root.getElementById(i);
export const rand = Math.random;
export const pick = (a) => a[(rand() * a.length) | 0];
export const TAU = Math.PI * 2;
export const COL = [
  '#f4efe4',
  '#e8c9ad',
  '#d9967a',
  '#b9503f',
  '#d9a441',
  '#8fa36a',
  '#4f8c86',
  '#8fb4c4',
  '#3f6387',
  '#8a7aa3',
  '#cf97a4',
  '#4d575c',
  '#ffffff',
  '#ffffff',
  '#5b7f8a',
  '#7d9068',
  '#a8553c',
  '#3d5a6c',
];
/* Icons: the same picture everywhere, in the costs, the gains and what flies up */
export const ICONS = {
  wood: '<path d="M3 9.500 15 5l5.500 3.500v5L8.500 19 3 15z" fill="#a8733f"/><path d="M8.500 13.500 20.500 8.500v5L8.500 19z" fill="#8a5a2e"/><ellipse cx="5.800" cy="14" rx="3" ry="4.200" fill="#e9c795"/><ellipse cx="5.800" cy="14" rx="1.300" ry="2" fill="none" stroke="#a8733f"/>',
  stone:
    '<path d="M3 16l3-8 6-3.500 6 3 3 7.500-3 4H6z" fill="#a49d90"/><path d="M6 8l6-3.500 6 3-5.500 3.500z" fill="#cfc9bd"/><path d="M12.500 11 18 7.500l3 7.500-3 4h-4z" fill="#837b6e"/>',
  metal:
    '<path d="M2.500 17 6 9h12l3.500 8z" fill="#6d8ea1"/><path d="M6 9l2-3h8l2 3z" fill="#cfe0ea"/><path d="M8.500 11h7l1 3.500h-9z" fill="#9dbbca"/>',
  ring: '<circle cx="12" cy="12" r="7.500" fill="none" stroke="#a87708" stroke-width="5"/><circle cx="12" cy="12" r="7.500" fill="none" stroke="#ffc93f" stroke-width="3.400"/>',
  xp: '<path d="M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.300l-5.900 3.200 1.200-6.500L2.500 9.400l6.600-.9z" fill="#ffc93f" stroke="#a87708"/>',
  part: '<path d="M10 3h4l.6 2.600 2 .9 2.300-1.400 2.400 2.700-1.600 2.100.7 2.100L21 13v3l-2.500.6-1 1.900.9 2.400-3.300 1.400-1.600-2h-2.300l-1.600 2-3-1.500.7-2.500-1.200-1.800L3 16v-4l2.700-.5.8-2L5 7.300 7.600 4.700l2 1.200z" fill="#8fa3ad" stroke="#546873"/><circle cx="12" cy="12.500" r="3.200" fill="#fbf6ea" stroke="#546873"/>',
  parcel:
    '<path d="M3 8l9-4 9 4v9l-9 4-9-4z" fill="#d9a55a"/><path d="M3 8l9 4 9-4-9-4z" fill="#efc787"/><path d="M12 12v9" stroke="#a8733f"/><path d="M7.500 6l9 4v3" fill="none" stroke="#e8513c" stroke-width="2"/>',
};
export const icon = (k) => `<i class="pi"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg></i>`;
/* What has just been earned rises above the character, with its icon. */
now.popN = 0;
export function pop(k, t) {
  const e = document.createElement('div');
  e.className = 'pop';
  e.innerHTML = icon(k) + `<b>${t}</b>`;
  const n = now.popN++ % 4;
  e.style.left = 50 + (n % 2 ? 1 : -1) * (n ? 11 : 0) + '%';
  e.style.animationDelay = n * 0.09 + 's';
  $('hud').append(e);
  setTimeout(() => e.remove(), 1900);
}
/* A game button answers as soon as it is touched, even when the other thumb holds the stick. */
export const onPress = (id, f) => {
  const e = $(id);
  e.addEventListener('pointerdown', (q) => {
    q.preventDefault();
    if (!e.disabled) f();
  });
  e.onclick = (q) => {
    if (!q.detail) f();
  };
};
export const smooth1 = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
/* What is written at the top of the screen: a message comes just under it, in the same column, and covers nothing. */
const ABOVE = ['lvl', 'todo', 'gauge', 'style', 'hint', 'guest'];
export function placeMessage() {
  const e = $('toast'),
    page = $('sheet').hidden ? 0 : $('sheet').getBoundingClientRect().top;
  e.style.bottom = page > 90 ? innerHeight - page + 10 + 'px' : '';
  const low = Math.max(
    50,
    ...ABOVE.map((id) => $(id))
      .filter((q) => q && !q.hidden && q.offsetHeight && getComputedStyle(q).visibility !== 'hidden')
      .map((q) => q.getBoundingClientRect().bottom),
  );
  e.style.top = $('sheet').hidden ? low - $('hud').getBoundingClientRect().top + 9 + 'px' : '';
}
/* One message at a time, each long enough to be read: those that follow wait for their turn, three at most. */
const messages = [];
let shownAt = 0;
function nextMessage() {
  const e = $('toast'),
    s = messages.shift();
  e.classList.toggle('on', !!s);
  shownAt = s ? performance.now() : 0;
  if (!s) return;
  e.textContent = s;
  placeMessage();
  now.toastTimer = setTimeout(nextMessage, messages.length ? 1500 : 2900);
}
export const toast = (s) => {
  if (messages.includes(s) || (shownAt && $('toast').textContent === s)) return;
  messages.push(s);
  if (messages.length > 3) messages.shift();
  const left = shownAt ? 1400 - (performance.now() - shownAt) : 0;
  clearTimeout(now.toastTimer);
  if (left > 0) now.toastTimer = setTimeout(nextMessage, left);
  else nextMessage();
};
export const escapeText = (s) => s.replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');
