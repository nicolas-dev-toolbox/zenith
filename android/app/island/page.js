/* The page of the island, inside the app but out of reach of its styles: a shadow root on top of everything. */
import { svg } from './icons.js';

/* While the island is getting ready: the island itself, drawn, with a plane that lands as the bar fills up. */
const LOADING = `<div id="boot">
  <svg class="view" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f6fb5"/><stop offset=".55" stop-color="#8fcdf0"/><stop offset="1" stop-color="#ffe3bd"/></linearGradient>
      <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2fb3b8"/><stop offset="1" stop-color="#0b4f7d"/></linearGradient>
    </defs>
    <rect width="390" height="844" fill="url(#g1)"/>
    <circle cx="292" cy="372" r="92" fill="#fff3d6" opacity=".35"/><circle cx="292" cy="372" r="54" fill="#fff6e0"/>
    <g fill="#fff" class="c1"><path d="M30 190q8-22 32-18 10-20 34-12 22-8 30 14 22 0 20 16z" opacity=".9"/><path d="M250 118q6-16 24-13 8-14 25-9 16-5 22 10 16 0 15 12z" opacity=".75"/></g>
    <g fill="#fff" class="c2"><path d="M120 292q7-18 27-15 8-16 28-10 18-6 25 11 18 0 17 14z" opacity=".55"/></g>
    <path d="M0 470q60-26 120-8t130-14 140 8v60H0z" fill="#79b9cf" opacity=".6"/>
    <path d="M62 560c6-46 36-60 62-78 20-14 34-52 62-52 30 0 34 34 60 50 30 18 78 24 88 80z" fill="#4f8a4a"/>
    <path d="M100 560c10-34 44-38 70-50 28-12 44-22 78-6 32 14 62 24 72 56z" fill="#6fae57"/>
    <path d="M40 566c30-26 90-22 150-22s126-4 160 22z" fill="#efd9a3"/>
    <g><path d="M291 470h14l4 72h-22z" fill="#fbf6ea"/><path d="M289.500 494h17l1 14h-19z" fill="#d9483b"/><path d="M288 522h20l1 14h-22z" fill="#d9483b"/><rect x="289" y="458" width="18" height="13" rx="2" fill="#ffd45c"/><path d="M286 459l12-12 12 12z" fill="#123440"/></g>
    <g><path d="M120 546v-24q26-22 52 0v24z" fill="#e9e2d2"/><path d="M116 524q30-28 60 0l-4 4q-26-22-52 0z" fill="#a8233a"/><path d="M129 546v-15h34v15z" fill="#123440"/></g>
    <g fill="#3d7a3f"><path d="M206 540l-12-26h7l-9-20h8l8-20 8 20h8l-9 20h7l-12 26z"/><path d="M232 544l-10-22h6l-8-17h7l7-17 7 17h7l-8 17h6l-10 22z"/></g>
    <g><path d="M83 552q4-30-4-48l5-1q8 20 5 49z" fill="#8a5a2e"/><path d="M80 504q-20-12-30 4 16-6 30-4-10-18-24-12 14 2 24 12 4-20 18-18-12 4-16 18 18-8 26 6-12-6-26-6z" fill="#3d8a4a"/></g>
    <rect y="560" width="390" height="284" fill="url(#g2)"/>
    <g class="w1" fill="#bdf0ec"><path d="M-60 566q30 9 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0v6q-30 9-60 0t-60 0-60 0-60 0-60 0-60 0-60 0-60 0z" opacity=".8"/></g>
    <g class="w2" fill="#8fdcdc"><path d="M-60 600q30 8 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0v4q-30 8-60 0t-60 0-60 0-60 0-60 0-60 0-60 0-60 0z" opacity=".45"/></g>
  </svg>
  <div class="ti"><h1>Your island</h1><p></p>
    <div id="ld"><i><svg viewBox="0 0 48 24" aria-hidden="true"><path d="M3 13c8-4 25-4 34-1 5 1.500 8 3 8 4s-3 2-8 2H12C8 18 4 16 3 13z" fill="#fbf6ea"/><path d="M4 13L1 3h6l8 9z" fill="#a8233a"/><path d="M24 15l-9 8h-5l5-8z" fill="#c9d3da"/><path d="M36 12.500l5 1.500h-6z" fill="#123440"/></svg></i></div>
    <button class="btn alt" id="quit" hidden>Back to the sky</button>
  </div>
</div>`;
const HTML = `<link rel="stylesheet" href="island.css">
<canvas id="cv" aria-label="Your island in 3D"></canvas>
<div id="zone" aria-label="Walk"></div>
<div id="hud">
  <button id="lvl" aria-label="Your island"></button>
  <div id="signs"></div>
  <div id="todo"></div>
  <nav id="bar">
    <button id="ca">${svg('home')}Places</button>
    <button id="md">${svg('talk')}Mado</button>
    <button id="mn">${svg('menu')}Menu</button>
  </nav>
  <nav id="guest">
    <button id="go">${svg('present')}Offer</button>
    <button id="gh">${svg('home')}Home¦go back to my island</button>
  </nav>
  <button class="rd" id="out" aria-label="Back¦go back">${svg('close')}<span>Back on foot</span></button>
  <button class="rd" id="undo" aria-label="Undo" hidden disabled>${svg('undo')}</button>
  <div id="tank" hidden><i></i></div>
  <div id="joy" aria-hidden="true"><i></i></div>
  <button id="do" hidden>${svg('hand')}<span></span></button>
  <div id="throttle" role="slider" aria-label="Throttle" aria-valuemin="0" aria-valuemax="100" tabindex="0" hidden><i></i><b>Throttle</b></div>
  <div id="hint" role="status" hidden></div>
  <div id="gauge" hidden><b></b><span></span></div>
  <button id="fl" class="fb sm" hidden>${svg('flaps')}Flaps<b></b></button>
  <button id="br" class="fb sm" hidden>${svg('brakes')}Brakes</button>
  <button id="hv" class="fb sm" hidden>${svg('hover')}Hover</button>
  <button id="hu" class="fb" hidden>${svg('climb')}Climb</button>
  <button id="hd" class="fb" hidden>${svg('descend')}Descend</button>
  <div id="way" hidden>${svg('arrow')}<b></b></div>
  <div id="toast" role="status"></div>
  <button id="call" hidden>${svg('wave')}Wave</button>
  <div id="talk" role="status" hidden></div>
  <div id="sheet" hidden></div>
  <div id="obj" hidden></div>
  <button id="act" hidden></button>
  <button id="bst" class="fb sm" hidden>${svg('arrow')}Turbo</button>
  <button id="trk" class="fb sm" hidden>${svg('special')}Trick</button>
  <div id="style" hidden></div>
  <div id="wind" aria-hidden="true"></div>
  <button id="off" hidden>${svg('exit')}Get out</button>
  <div id="gift" hidden></div>
  <div id="big" hidden></div>
  <div id="fade"></div>
</div>
${LOADING}`;

export const host = document.createElement('div');
host.id = 'island';
host.hidden = true;
export const root = host.attachShadow({ mode: 'open' });
root.innerHTML = HTML;
document.body.append(host);
