/* The Hangar. Its public functions are the only door for the other scripts. */
import { awayBanner } from './away.js';
import { byId } from './base.js';
import { lastPass } from './cards.js';
import { CANON, SPACE_OBJECTS, airlines, shownName, typesOf } from './catalog.js';
import { shortTitle } from './challenges.js';
import { showList } from './list.js';
import { closeHangar, goBack, isDark, openHangar } from './navigation.js';
import { recapDue } from './recap.js';
import { cardPicture, placeholderImage, silhouetteOf } from './pictures.js';
import { cardFamily, spaceCatalogue } from './rows.js';
import { EMPTY_GRID, ownWindow, showcasePage } from './showcase.js';
import { SILHOUETTES, silhouetteKey, thumbnailFor } from './silhouettes.js';
import { state } from './state.js';
import { ALL_AIRLINES, ALL_TYPES } from './world.js';
import './filters.js';
import './dialogs.js';
import './share.js';
import './lights.js';
import './facts.js';
import './details.js';
import './airline-page.js';
import './photos.js';
import './statistics.js';
import './reveal.js';
import './card-back.js';
import './enter.js';
import './pack.js';
import './effects.js';

window.Hangar = {
  thumbnailFor: thumbnailFor,
  isDark: isDark,
  cardFamily: cardFamily,
  vit: function () {
    return !!state.pageStack[0] && state.pageStack[0].k === 'vit';
  },
  empty: EMPTY_GRID,
  SIL: SILHOUETTES,
  silhouetteKey: silhouetteKey,
  cardPicture: cardPicture,
  shortTitle: shortTitle,
  pimg: placeholderImage,
  silhouetteOf: silhouetteOf,
  showcasePage: showcasePage,
  ownWindow: ownWindow,
  last: lastPass,
  refresh: function () {
    var s = state.pageStack[state.pageStack.length - 1];
    if (!byId('hg').hidden && s && s.k === 'abs') {
      awayBanner.y = byId('hg').scrollTop;
      awayBanner();
    } else if (
      !byId('hg').hidden &&
      !state.pageStack.length &&
      !byId('hg').classList.contains('rv') &&
      document.activeElement !== byId('hq')
    ) {
      var y0 = byId('hg').scrollTop;
      showList();
      byId('hg').scrollTop = y0;
    }
  },
  recapDue: recapDue,
  open: openHangar,
  back: goBack,
  close: closeHangar,
  types: CANON,
  all: ALL_TYPES,
  airlines: ALL_AIRLINES,
  objs: spaceCatalogue,
  nameOf: shownName,
  cies: airlines,
  typesOf: typesOf,
  ESP: SPACE_OBJECTS,
};
