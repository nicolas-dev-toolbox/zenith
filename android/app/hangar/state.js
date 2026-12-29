/* What several pages of the Hangar change: open page, tab, search. */
export const state = {
  pageStack: [],
  tab: 'col',
  category: '',
  query: '',
  chosenLight: 'now',
  drawToken: 0,
  chosenSpaceLight: 'orbite',
  /* Shock waves and embers, more numerous with the level. */
  gyroOn: 0,
  /* Dark picture under the clock and battery: they turn white, then get their colour back when scrolling down. */
  darkTop: false,
};
