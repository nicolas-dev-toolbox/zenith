/* Every picture of a command, drawn once: the same action always has the same one. */
const SHAPES = {
  fleet:
    '<path d="M12 3c1.200 0 1.800 1.600 1.800 3.200v3.300l7.200 4.300v2.200l-7.200-2.200v4.200l2.200 1.700v1.800L12 20.300l-4 1.200v-1.800l2.200-1.700v-4.200L3 16v-2.200l7.200-4.300V6.200C10.200 4.600 10.800 3 12 3z" fill="currentColor" stroke-width="1"/>',
  build: '<path d="M14 6.500l3.500 3.500M4 20l9-9M11 5l4-2 6 6-2 4-3-1-4-4z"/>',
  games: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5H4c0 4 1 5 3.500 5.500M17 5h3c0 4-1 5-3.500 5.500M12 14v4M8 20h8"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  above: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  undo: '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
  hand: '<path d="M8 13V6a1.800 1.800 0 0 1 3.600 0v5l5.500 1.200a2 2 0 0 1 1.500 2.300L18 20H9.500L5 14.500a1.500 1.500 0 0 1 2.300-1.900z"/>',
  wave: '<path d="M8 12V6.500a1.400 1.400 0 0 1 2.800 0V11 5a1.400 1.400 0 0 1 2.800 0v6-4.500a1.400 1.400 0 0 1 2.800 0V13.500c0 4-2 6.500-5.200 6.500-2.600 0-4-1.200-5.400-3.600L4 13.600c-.8-1.400 1-2.600 2-1.500zM19 4.500c1 .9 1.600 2 1.800 3.300M3.200 7.800C3.400 6.500 4 5.400 5 4.500"/>',
  arrow: '<path d="M5 5l15 7-15 7 4-7z" fill="currentColor"/>',
  fly: '<path d="M3 20h18M3.500 11.500l2 3.500L21 9.500c-.5-2-2.500-2.500-4-2L13 9 7.500 5.500l-2 .7L8.500 11l-3 1z"/>',
  send: '<circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M6 16C8 8 12 13 17 7" stroke-dasharray="3 3"/>',
  unload: '<path d="M3 8l9-4 9 4v9l-9 4-9-4zM3 8l9 4 9-4M12 12v9"/>',
  repair:
    '<path d="M14.500 6.500a4 4 0 0 1 5-3l-2.500 2.500 1 2 2 1 2-2.500a4 4 0 0 1-5.500 4.500L8 20a2.100 2.100 0 0 1-3-3z" transform="translate(-1 0)"/>',
  add: '<path d="M12 5v14M5 12h14"/>',
  remove: '<path d="M5 12h14"/>',
  look: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>',
  check: '<path d="M5 12.500l5 5L19 7"/>',
  lock: '<path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z"/>',
  flaps: '<path d="M3 9c6-2.500 11-2.500 14 0M17 9l4 6M3 9c5 1.500 9 1.500 14 0"/>',
  brakes: '<circle cx="12" cy="12" r="5"/><path d="M5 6a9 9 0 0 0 0 12M19 6a9 9 0 0 1 0 12M12 10v2.500M12 15v.1"/>',
  hover: '<path d="M4 6h16M12 6v4M8 10h8l2 4H7zM8 19h8M12 14v5"/>',
  climb: '<path d="M12 20V5M6 11l6-6 6 6"/>',
  descend: '<path d="M12 4v15M6 13l6 6 6-6"/>',
  light: '<path d="M12 6v14M3 9.500h18M9 19h6"/><circle cx="12" cy="10" r="2"/>',
  heli: '<path d="M4 5h14M11 5v3M5 12a6 4 0 0 1 12 0v2H9c-2 0-4-1-4-2zM17 12h5M7 18h10"/>',
  liner: '<path d="M2 13c4-3 14-3 19-1 1 .5 1 2-1 2.500H6zM9 14l4 5h2l-1-5M4 12L3 7h2l3 4"/>',
  special: '<path d="M12 3l2 7 7 5v2l-7-2-1 4h-2l-1-4-7 2v-2l7-5z"/>',
  circuits: '<circle cx="12" cy="13.500" r="7.500"/><path d="M12 13.500V9M9.500 2.500h5M12 2.500V6M18 7l1.500-1.500"/>',
  paint:
    '<path d="M12 3a9 9 0 1 0 0 18c2 0 2-2 1-3s0-3 2-3h3c2 0 3-1 3-3 0-5-4-9-9-9z"/><circle cx="8" cy="10" r="1"/><circle cx="12.500" cy="7.500" r="1"/>',
  hangar: '<path d="M3 20V10l9-5.500 9 5.500v10M7 20v-7h10v7M7 16.500h10"/>',
  friends:
    '<circle cx="8.500" cy="8" r="3.500"/><path d="M2 20c0-4 2.800-6.500 6.500-6.500S15 16 15 20M15.500 4.800a3.500 3.500 0 0 1 0 6.400M18 14.200c2.500 1 4 3 4 5.800"/>',
  present:
    '<path d="M4 11h16v9H4zM3 7.500h18V11H3zM12 7.500V20M12 7.500C9 7.500 7 6.500 7 5s3-2 5 2.500C14 3 17 3.500 17 5s-2 2.500-5 2.500z"/>',
  talk: '<path d="M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5"/>',
  tower: '<path d="M7 4h10l2 5H5zM8 9l1 12h6l1-12M12 4V1.500M9.500 14h5"/>',
  museum: '<path d="M3 9l9-5 9 5zM5 9v9M10 9v9M14 9v9M19 9v9M3 20h18"/>',
  island: '<path d="M2 18c3-3 6-3 10-1s7 1 10-1M8 15c0-5 2-8 5-10M13 5c3-1 5 0 6 2M13 5c-3-1-5 0-6 2"/>',
  sort: '<path d="M7 4v16M3.500 16.500L7 20l3.500-3.500M13 6h8M13 12h6M13 18h4"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  book: '<path d="M5 4h14v16H5zM9 4v16M12 9h4M12 13h4"/>',
  gear: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  exit: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.400-1 .9-1 1.700M12 16.500v.1"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  sky: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3"/>',
};
export const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${SHAPES[name]}</svg>`;
/** A button of a panel: picture, word, and what it does (data attributes). */
export const button = (name, word, data, look = '') =>
  `<button class="btn ic ${look}" ${data}>${svg(name)}${word}</button>`;
