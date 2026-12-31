/* What there is to play: here, and in the pages of the app that belong to the game. */
import { svg } from './icons.js';
import { PANELS } from './sheets.js';

const ICONS = {
  guess:
    '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.400-1 .9-1 1.700M12 16.500v.1"/>',
  day: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',
  fleets: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.500 13v7M13 16.500h7"/>',
  places:
    '<path d="M12 21s7-6.500 7-11.500a7 7 0 0 0-14 0C5 14.500 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
};
/** What the app opens for each of them. */
export const APP_PAGES = {
  challenges: { tab: 'defi' },
  guess: { page: 'guess' },
  day: { page: 'day' },
  fleets: { page: 'fleets' },
  places: { page: 'places' },
  quit: undefined,
};
const tile = (data, picture, name, detail) =>
  `<button ${data}>${picture}<b>${name}</b><small>${detail}</small></button>`;
const drawn = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;

PANELS.games = () =>
  `<h2>${svg('games')}Games</h2><h3>On the island</h3><div class="mt">${
    tile('data-p="circuits"', svg('circuits'), 'Circuits', 'Times and medals') +
    tile('data-p="visits"', svg('friends'), 'Islands of my friends', 'Visit, offer a present') +
    tile('data-p="notebook"', svg('check'), 'Ideas of the day', 'Three each day')
  }</div><h3>With the real sky</h3><div class="mt">${
    tile('data-app="challenges"', svg('games'), 'Missions and trophies', 'Of the day, wanted, series') +
    tile('data-app="guess"', drawn('guess'), 'Silhouettes', 'Which aircraft is it?') +
    tile('data-app="fleets"', drawn('fleets'), 'Airline fleets', 'To complete') +
    tile('data-app="places"', drawn('places'), 'Logbook', 'Your stamps') +
    tile('data-app="day"', drawn('day'), 'Your day', 'What passed above you')
  }</div>`;
