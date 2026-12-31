/* The page of the island, inside the app but out of reach of its styles: a shadow root on top of everything. */
import { svg } from './icons.js';

const HTML = `<link rel="stylesheet" href="island.css">
<canvas id="cv" aria-label="Your island in 3D"></canvas>
<div id="zone" aria-label="Walk"></div>
<div id="hud">
  <button id="lvl" aria-label="Your island"></button>
  <div id="todo"></div>
  <nav id="bar">
    <button id="ca">${svg('fleet')}Fleet¦aircraft of the player</button>
    <button id="bu">${svg('build')}Build¦verb</button>
    <button id="gm">${svg('games')}Games</button>
    <button id="vw">${svg('above')}View¦from above</button>
    <button id="mn">${svg('menu')}Menu</button>
  </nav>
  <button class="rd" id="out" aria-label="Back¦go back">${svg('close')}</button>
  <button class="rd" id="undo" aria-label="Undo" hidden disabled>${svg('undo')}</button>
  <div id="tank" hidden><i></i></div>
  <div id="joy" aria-hidden="true"><i></i></div>
  <button id="do" hidden>${svg('hand')}<span></span></button>
  <div id="throttle" role="slider" aria-label="Throttle" aria-valuemin="0" aria-valuemax="100" tabindex="0" hidden><i></i><b>Throttle</b></div>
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
  <div id="gift" hidden></div>
  <div id="big" hidden></div>
  <div id="fade"></div>
</div>
<div id="boot"><h1>Your island</h1><p></p><div id="ld"><i></i></div><button class="btn alt" id="quit">Back to the sky</button></div>`;

export const host = document.createElement('div');
host.id = 'island';
host.hidden = true;
export const root = host.attachShadow({ mode: 'open' });
root.innerHTML = HTML;
document.body.append(host);
