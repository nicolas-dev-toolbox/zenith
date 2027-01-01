/* The Island tab: the game around the cards, read the first time it is opened. */
import { byId, toast } from './base.js';
import { closeSet } from './settings.js';
import { state } from './state.js';

let island = null,
  coming = false;

function closeOthers() {
  if (!byId('po').hidden) Friends.close();
  if (!byId('hg').hidden) Hangar.close();
  if (!byId('set').hidden) closeSet();
}
/* A page of the app opened from the island: closing it comes back here, unless another tab was chosen. */
function visitPage(request) {
  document.body.dataset.from = 'island';
  Hangar.open(request);
  const watch = new MutationObserver(() => {
    if (!byId('hg').hidden) return;
    watch.disconnect();
    delete document.body.dataset.from;
    openIsland();
  });
  watch.observe(byId('hg'), { attributes: true, attributeFilter: ['hidden'] });
}
/* friend: whose island to walk on, mine otherwise. */
export async function openIsland(friend) {
  if (coming) return;
  coming = true;
  closeOthers();
  window.Plane && window.Plane.stop();
  state.onIsland = true;
  try {
    island ||= await import(new URL('island.js', location.href).href);
    await island.open((request) => {
      state.onIsland = false;
      if (request?.friend) {
        Friends.openFriend(request.friend);
        if (request.why) toast('Your friend has no island to visit yet');
      } else if (request) visitPage(request);
      else ZENITH.paint();
    }, friend);
  } catch (e) {
    state.onIsland = false;
    console.warn('island', e);
    toast('The island cannot open for now');
  }
  coming = false;
}
export const islandBack = () => !!island && island.back();
byId('play').onclick = () => openIsland();
window.Isle = { visit: openIsland, back: islandBack };
