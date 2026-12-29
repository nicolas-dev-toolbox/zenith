/* The right picture for the right aircraft. Rule: a photo is shown only if its caption really names this model.
   The same number can belong to two aircraft (French Navy: Rafale 9 and Atlantique 9), and image search sometimes returns a neighbour (A319 for A320).
   The caption is compared with ALL known models: ours has to be the best match. In doubt, no photo.
   Planespotters writes registration, operator and model in the address of the photo; Wikimedia, in the title. Same rule in the Java and Swift code, with the same patterns file. */
var Media = (function () {
  /* Patterns of their own for a code, when the name is not enough: lowercase address, words separated by hyphens. */
  var ALI = {
    A318: 'a318',
    A319: 'a319-\\d{3}(?!n)|a319$',
    A320: 'a320-\\d{3}(?!n)|a320$',
    A321: 'a321-\\d{3}(?!n)|a321$',
    A19N: 'a319-\\d{3}n|a319-?neo',
    A20N: 'a320-\\d{3}n|a320-?neo',
    A21N: 'a321-\\d{3}n|a321-?neo',
    A332: 'a330-2|a330-mrtt|kc-30',
    A333: 'a330-3',
    A338: 'a330-8',
    A339: 'a330-9',
    A306: 'a300-?(b4-)?6|a300f',
    A310: 'a310',
    A359: 'a350-9',
    A35K: 'a350-10',
    A388: 'a380',
    A342: 'a340-2',
    A343: 'a340-3',
    A345: 'a340-5',
    A346: 'a340-6',
    A3ST: 'beluga(?!-?xl)|a300-?b4-608st|a300-600st',
    A337: 'beluga-?xl|a330-743l|a330-700l',
    B732: '737-2',
    B733: '737-3',
    B734: '737-4',
    B735: '737-5',
    B736: '737-6',
    B737: '737-7[0-9a-z]{2}(wl)?(-|$)',
    B738: '737-8[0-9a-z]{2}(wl)?(-|$)(?!max)',
    B739: '737-9[0-9a-z]{2}(er)?(wl)?(-|$)',
    B37M: '737-7(-|-?max|$)|max-7',
    B38M: '737-8(-|$)|737-8200|737-max-8|max-8',
    B39M: '737-9(-|$)|max-9',
    B3XM: '737-10|max-10',
    B741: '747-1',
    B742: '747-2',
    B743: '747-3',
    B744: '747-4(?!09-?lcf)',
    B748: '747-8',
    BLCF: 'lcf|dreamlifter',
    B752: '757-2',
    B753: '757-3',
    B762: '767-2',
    B763: '767-3',
    B764: '767-4',
    B772: '777-2(?!..-?lr|..lr)',
    B77L: '777-2..-?lr|777-f',
    B773: '777-3(?!..-?er|..er)',
    B77W: '777-3..-?er',
    B788: '787-8',
    B789: '787-9',
    B78X: '787-10',
    B703: '707|c-137|e-3|kc-137',
    B712: '717',
    B722: '727-2',
    B721: '727-1',
    AT43: 'atr-?42-3',
    AT72: 'atr-?72-2',
    AT75: 'atr-?72-5',
    AT76: 'atr-?72-6|72-600',
    DH8A: '(dash-?8|dhc-?8)-?q?1',
    DH8B: '(dash-?8|dhc-?8)-?q?2',
    DH8C: '(dash-?8|dhc-?8)-?q?3',
    DH8D: '(dash-?8|dhc-?8)-?q?4|q400',
    E135: '(emb|erj)-?135',
    E145: '(emb|erj)-?145',
    E35L: 'legacy-6|135bj',
    E170: '(erj|e|embraer)-?170(?!-200)',
    E75L: '175|170-200',
    E75S: '175|170-200',
    E190: '190(?!-[234]00|-e2)',
    E195: '195(?!-e2|-4)|190-200',
    E290: '190-e2|190-300|190-stde2',
    E295: '195-e2|190-400',
    CRJ1: 'crj-?1\\d\\dl?|2b19',
    CRJ2: 'crj-?2|2b19|challenger-850',
    CRJ7: 'crj-?70|2c10|crj-?550',
    CRJ9: 'crj-?90|2d24',
    CRJX: 'crj-?10',
    BCS1: 'a220-1|cs100|1a10-?bd-?500|bd-500-1a10',
    BCS3: 'a220-3|cs300|bd-500-1a11',
    MD11: 'md-11',
    F70: 'fokker-70|f-?28-0070|f70',
    F100: 'fokker-100|f-?28-0100|f100',
    SU95: 'superjet|rrj',
    SF34: '340',
    SB20: '2000',
    J328: '328',
    D328: '328',
    JS32: 'jetstream-3|31|32',
    JS41: 'jetstream-4|41',
    B461: '146-1',
    B462: '146-2',
    B463: '146-3',
    RJ85: 'rj-?85',
    RJ1H: 'rj-?100',
    ATLA: 'atlantique|atlantic',
    RFAL: 'rafale',
    MIR2: 'mirage-2000',
    EUFI: 'typhoon|eurofighter|ef-?2000',
    F35: 'f-35',
    F16: 'f-16',
    F15: 'f-15',
    C130: 'c-130(?!-?j)|c-130h|hercules',
    C30J: 'c-130j|hercules|lm-100',
    C160: 'transall|c-160',
    C295: 'c?-?295',
    CN35: 'cn-?235',
    A400: 'a400m?',
    C17: 'c-17',
    P3: 'p-3|orion',
    P8: 'p-8|poseidon',
    E2: 'e-2|hawkeye',
    E3TF: 'e-3|sentry',
    E3CF: 'e-3|sentry',
    K35R: '(k?c)-135',
    K35E: '(k?c)-135',
    A332M: 'mrtt',
    V22: 'v-22|osprey',
    AJET: 'alpha-?jet',
    FOUG: 'magister|cm-?170',
    TUCA: 'tucano|emb-312',
    PC21: 'pc-21',
    PC9: 'pc-9',
    PC7: 'pc-7',
    HAWK: 'hawk',
    M339: 'mb-?339',
    L39: 'l-39',
    TBM7: 'tbm-?700|tbm7',
    TBM8: 'tbm-?(700n|8)',
    TBM9: 'tbm-?(700n|9)',
    E121: 'xingu|121',
    CL2T: '(cl-?[24]15|canadair|dhc-515)',
    DH8: 'dash-?8',
    EC20: 'ec-?120|h120',
    EC25: '(ec|as|h)-?[27]25|caracal|super-puma',
    EC30: '(ec|h)-?130',
    EC35: '(ec|h)-?135',
    EC45: '(ec|h)-?145|bk-?117-?d|lakota|uh-72',
    EC55: '(ec|h)-?155',
    EC75: '(ec|h)-?175',
    H160: 'h?160',
    AS50: '(as-?350|h-?125|ecureuil|astar)',
    AS55: '(as-?355|ecureuil|twinstar)',
    AS65: '(as|sa)-?36[56]|dauphin|panther|as565',
    AS32: '(as|as)-?[35]32|super-puma|cougar',
    PUMA: 'sa-?330|puma',
    GAZL: 'gazelle|34[12]',
    ALO2: 'alouette',
    ALO3: 'alouette',
    BK17: 'bk-?117(?!-?d)',
    B105: 'bo-?105',
    TIGR: 'tigre|tiger|ec-?665',
    NH90: 'nh-?90',
    LYNX: 'lynx|wildcat',
    A109: '(a|aw)-?109',
    A119: '(a|aw)-?119',
    A139: '(ab|aw)-?139',
    A169: '(aw)-?169',
    A189: '(aw)-?1[48]9',
    EH10: '(eh|aw)-?101|merlin',
    H60: 'h-?60|s-?70|hawk',
    S76: 's-?76',
    S92: 's-?92|h-92',
    S61: 's-?61|sea-?king|h-3',
    H47: 'h-47|chinook',
    H53: 'h-53|stallion',
    H53S: 'h-53|stallion',
    H64: 'h-64|apache',
    R22: 'r-?22',
    R44: 'r-?44',
    R66: 'r-?66',
    B06: '206(?!-?l)|jetranger|oh-58',
    B06T: '206l?t',
    B407: '407',
    B412: '412',
    B429: '429',
    B505: '505',
    UH1: 'uh-1|205|iroquois|huey',
    G2CA: 'cabri|g2',
    H500: '369|500|530',
    MI8: 'mi-?(8|17|171)',
    MI24: 'mi-?(24|35)',
    C25A: '525a|cj2',
    C25B: '525b|cj3',
    C25C: '525c|cj4',
    C25M: '525-?(citation-?)?m2|m2',
    C525: '525(?![abc])|cj1|citationjet(?!-cj[234])',
    C500: 'cessna-500|citation-(i$|i-)',
    C501: '501',
    C560: '560(?!-?xl)|citation-(v|ultra|encore)',
    C56X: '560-?xl|excel|xls',
    C650: '650|citation-(iii|vi)',
    C680: '680(?!a)|sovereign',
    C68A: '680a|latitude',
    C700: '700|longitude',
    C750: '750|citation-x',
    E50P: '500|phenom-100',
    E55P: '505|phenom-300',
    E545: '545|legacy-450|praetor-500',
    E550: '550|legacy-500|praetor-600',
    GLF3: 'g-?iii',
    GLF4: 'g-?iv|g-?4|g[34]50|g300',
    GLF6: 'g-?vi(?!i)|g-?650',
    GA6C: 'g-?vii|g-?600',
    GA7C: 'g-?viii|g-?700',
    GA8C: 'g-?viii|g-?800',
    G280: 'g-?280',
    GALX: 'g-?200|galaxy|1126',
    ASTR: 'astra|g-?100|1125',
    GLEX: 'global-(express|6|xrs)|1a10',
    GL5T: 'global-5|1a11',
    GL7T: 'global-7|2a12',
    CL30: 'challenger-300|bd-100',
    CL35: 'challenger-3500?|bd-100',
    CL60: 'challenger-6|cl-600-2b16|cl-60[0145]',
    FA10: 'falcon-10',
    FA20: 'falcon-20|gardian|hu-25',
    FA50: 'falcon-50',
    FA7X: 'falcon-7x',
    FA8X: 'falcon-8x',
    FA6X: 'falcon-6x',
    F900: 'falcon-900',
    F2TH: 'falcon-2000',
    H25A: '125|hawker',
    H25B: '125|hawker-?[789]',
    H25C: '125|hawker-?1000',
    BE40: 'beechjet|400|t-1',
    PRM1: 'premier|390',
    HDJT: 'hondajet|ha-420',
    SF50: 'vision|sf-?50',
    PC24: 'pc-24',
    LJ24: 'learjet-24',
    LJ25: 'learjet-25',
    LJ31: 'learjet-31',
    LJ35: 'learjet-3[56]|c-21',
    LJ40: 'learjet-40',
    LJ55: 'learjet-55',
    LJ60: 'learjet-60',
    EA50: 'eclipse|ea-?500',
    BE30: '300',
    B350: '350|b300',
    BE10: '[ab]?-?100|u-21',
    B190: '1900',
    PC12: 'pc-12',
    C208: '208|caravan',
    P180: '180|avanti',
    SW4: 'metro|merlin|sa-?22[67]|c-26',
    D228: '228',
    L410: '410',
    DHC6: 'dhc-?6|twin-otter',
    C212: '212',
    AN26: 'an-26',
    AN24: 'an-24',
    A124: 'an-124',
    A225: 'an-225',
    IL76: 'il-76',
    PA24: 'pa-?24|comanche',
    PA34: 'pa-?34|seneca',
    PA44: 'pa-?44|seminole',
    PA18: 'pa-?18|super-cub',
    PA31: 'pa-?31',
    C172: '172(?!rg)',
    C72R: '172rg|cutlass',
    C150: '150',
    C152: '152',
    SR20: 'sr-?20',
    SR22: 'sr-?22(?!t)',
    S22T: 'sr-?22t',
    DR40: 'dr-?400|dr-?4',
    DA40: 'da-?40',
    DA42: 'da-?42',
    DA62: 'da-?62',
    DA50: 'da-?50',
    DV20: 'da-?20|dv-?20|katana',
    BE35: '35|bonanza',
    BE33: '33|bonanza',
    BE58: '58|baron',
    BE55: '55|baron',
    CRUZ: 'sportcruiser|pipersport|sport-?cruiser',
    WT9: 'wt-?9|dynamic',
    EVSS: 'sportstar',
    EV97: 'ev-?97|eurostar',
    RALL: 'rallye',
    L8: 'luscombe',
    FDCT: 'ct(ls|sw|-|$|2k)',
    EAGL: 'eagle|christen',
    ULAC: '.',
    GLID: '.',
    GLIM: '.',
    BALL: '.',
    SHIP: '.',
    GYRO: '.',
    PARA: '.',
    DRON: '.',
    ZZZZ: '.',
    /* Twins of the same family, told apart one by one. */
    C182: '[a-qsu-z]?182(?!-?rg)',
    C82S: 't182(?!-?rg)',
    C82R: 'r182|182-?rg',
    C82T: 'tr182|t182-?rg',
    C206: '([a-su-z][a-z]?)?206',
    T206: 't[a-z]?206',
    C210: '[a-oq-su-z]?210',
    T210: 't210',
    P210: 'p-?210',
    C10T: 'silver-eagle',
    P28A: 'pa-?28(?!r|-?2\\d\\d)',
    P28B: 'pa-?28-?2\\d\\d',
    P28R: 'pa-?28r(?!t)|arrow',
    P28T: 'pa-?28rt|turbo-arrow|arrow-(4|iv)',
    M20P: 'm-?20(?![km]|tn)',
    M20T: 'm-?20(k|m|tn)',
    PA46: 'pa-?46(?!-?[56]00|-?701|t|-meridian)|malibu(?!-meridian)',
    P46T: 'meridian|m500|pa-?46-?500',
    M600: 'm-?600|pa-?46-?600',
    M700: 'm-?700|pa-?46-?701',
    TAYB: 'taylorcraft(-us)?-b',
    TAYD: 'taylorcraft(-us)?-d',
    WACF: 'waco-[a-z]{0,2}f',
    WACO: 'waco-[a-z]{0,2}e',
    WACC: 'waco-[a-z]{0,2}c',
    BT36: '[ab]-?36tc|bonanza',
    BE36: '36(?!tc)|bonanza',
    GLAS: 'glasair(?!-glastar)',
    F18S: '(f-?a|f)-18-?([efg](-|$)|super)|super-hornet|ea-18|growler',
    F18H: '(f-?a|f|cf|ef|c)-18(?!-?[efg](-|$)|-super)',
    SONX: 'sonex(?!-waiex|-onex)',
    GLF5: 'g-?v(?!i)|g-?550',
    GA5C: 'g-?vii(?!-?g-?600)|g-?500',
    LEG2: 'lancair-legacy',
    LNC4: 'lancair-(4|iv)',
    TAMP: 'tb-?9(?!\\d)|tampico',
    TOBA: 'tb-?(10|200)|tobago',
    BE20: 'b?-?200|c-12',
    BE9T: 'f-?90|90-king-air',
    BE9L: '[ce]-?90',
    MD82: 'md-82|dc-9-82',
    TB20: 'tb-?20|trinidad(?!-tc)',
    TB21: 'tb-?21|trinidad-tc',
    AT45: 'atr-?42-5',
    AT46: 'atr-?42-6',
    C550: '550(?!b)|citation-ii(?!i)',
    C55B: '550b|bravo',
    LJ45: 'learjet-45',
    LJ75: 'learjet-7[05]',
    GLF2: 'g-?ii(?!i)|g-1159|gulfstream-2',
    HA4T: '4000|horizon',
    DG15: 'dga',
    GX: 'remos-gx',
    CASS: 'cassutt',
    MUS2: 'mustang-(ii|2)|m-2',
    MIMU: 'midget',
    C510: '510|citation-mustang',
    SLG2: 'sling-?2',
    SLG4: 'sling-?4',
    AR65: '65-?[cl]a|super-chief',
    AR6T: '65-?t|tandem',
    LNCE: 'lancair-es',
    LNC2: 'lancair-(320|360|235)|320',
  };
  var WORDS = {},
    EMPTY_WORDS =
      /^(private|custom|experimental|club|airlines?|airways|super|light|king|air|turbo|model|series|sport|aircraft|helicopters?|industries|general|north|american|star|eagle|twin|special|jet|aero|avion)$/;
  /* "San Francisco" → san-francisco: accents removed, everything else as hyphens. */
  function flatten(s) {
    return String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }
  /* Expression that recognises this model: its own pattern, otherwise the words of the name; a word with a digit is enough and wins (King Air 200: 200). */
  function motif(type) {
    if (WORDS[type] != null) return WORDS[type];
    if (ALI[type]) return (WORDS[type] = ALI[type]);
    var g = typeof GLO !== 'undefined' && GLO[type];
    if (!g) return (WORDS[type] = '');
    var L = [];
    flatten(g.n.replace(/\//g, ' '))
      .split(/-(?=[a-z]{4})|(?<=[a-z]{4})-/)
      .forEach(function (m) {
        m = m.replace(/^-|-$/g, '');
        if (!m || EMPTY_WORDS.test(m)) return;
        L.push(m);
      });
    var C = L.filter(function (m) {
        return /\d/.test(m) && m.replace(/-/g, '').length > 1;
      }),
      W = C.length
        ? C
        : L.filter(function (m) {
            return m.length > 3;
          });
    return (WORDS[type] = W.map(function (m) {
      return m.replace(/([a-z])-?(\d)/g, '$1-?$2').replace(/(\d)-(\d)/g, '$1-?$2') + (/\d$/.test(m) ? '(?!\\d)' : '');
    }).join('|'));
  }
  /* Start of a word required: "172" is not found in "n9172x". */
  function expr(t) {
    var m = motif(t);
    return m
      ? '(^|-)(?:' + (/^[\d(|\[\]a-z?.-]*$/.test(m) && /^\d/.test(m) ? '[a-z]{0,2}' : '') + '(?:' + m + '))'
      : '';
  }
  function net(s) {
    return s.replace(/^n\d[a-z0-9]*-/, '');
  }
  /* Manufacturers that changed name or bought each other: the caption can carry either. */
  var GRP = [
      'airbus eurocopter aerospatiale mbb bolkow messerschmitt sud nord',
      'boeing mcdonnell douglas',
      'bombardier canadair learjet gates havilland dehavilland viking',
      'beech beechcraft raytheon hawker',
      'cessna textron reims',
      'socata daher aerospatiale morane',
      'gulfstream grumman iai israel',
      'dassault breguet',
      'bae british avro hawker siddeley aerospace',
      'hughes md mcdonnell',
      'leonardo agusta agustawestland westland alenia finmeccanica',
      'lockheed sikorsky dynamics',
      'fairchild swearingen dornier',
      'piper csa czech',
      'atr alenia aerospatiale',
      'casa airbus eads',
      'rockwell commander',
      'embraer yabora',
      'diamond hoffmann',
    ].map(function (g) {
      return g.split(' ');
    }),
    markCache = {};
  function marks(type) {
    if (markCache[type]) return markCache[type];
    var g = typeof GLO !== 'undefined' && GLO[type],
      marksFound = g
        ? flatten(g.f)
            .split('-')
            .filter(function (w) {
              return (
                w.length > 1 &&
                !/^(us|uk|aircraft|the|and|general|industries|helicopters?|aviation|company|corp|aero|air|private|custom|experimental|flying|flight|classic|sport|club|national|american|canadian|general|force|navy|army)$/.test(
                  w,
                )
              );
            })
        : [],
      o = marksFound.slice();
    GRP.forEach(function (q) {
      if (
        marksFound.some(function (w) {
          return q.indexOf(w) >= 0;
        })
      )
        o = o.concat(q);
    });
    return (markCache[type] = o.filter(function (w, i) {
      return o.indexOf(w) === i;
    }));
  }
  /* Match between a caption and a model: 0 = none; a recognised figure counts three times, the right manufacturer wins. */
  var RX = {};
  function note(caption, type) {
    var x = RX[type];
    if (x === undefined) {
      var e = expr(type);
      x = RX[type] = e ? new RegExp(e, 'g') : null;
    }
    if (!x) return 0;
    x.lastIndex = 0;
    var m,
      score = 0,
      digits = 0;
    while ((m = x.exec(caption))) {
      if (!m[0]) {
        x.lastIndex++;
        continue;
      }
      var w = m[0].replace(/-/g, '');
      score += w.length * (/\d/.test(w) ? 3 : 1);
      if (/[a-z]/.test(w) && w.length > 2) digits = 1;
    }
    if (!score) return 0;
    var W = '-' + caption + '-';
    if (
      marks(type).some(function (w) {
        return W.indexOf('-' + w + '-') >= 0;
      })
    )
      return score + 100;
    return digits ? score : 0;
  }
  /* Best model for this caption? alone = on a tie, only the most common model wins (image found by search). */
  function gate(s, t, alone) {
    s = net(s);
    var n = note(s, t);
    if (!n) return false;
    var R = typeof RARE !== 'undefined' ? RARE.t : {},
      f = function (k) {
        return (R[k] && (R[k].h || R[k].n)) || 0;
      };
    for (var k in GLO) {
      if (k === t || VAGUE_TYPES.test(k)) continue;
      var q = note(s, k);
      if (q > n || (alone && q === n && f(k) > f(t))) return false;
    }
    return true;
  }
  var VAGUE_TYPES = /^(ULAC|GLID|GLIM|BALL|SHIP|GYRO|PARA|DRON|ZZZZ)$/;
  function legend(u) {
    var m = /planespotters\.net\/photo\/\d+\/([^?#]+)/.exec(u || '');
    return m ? flatten(decodeURIComponent(m[1])) : '';
  }
  /* Civil registration, so unique in the world: F-GKXY, N707JT, EC-ISI. A plain military number is not. */
  function civilian(r) {
    return /^([A-Z0-9]{1,2}-[A-Z0-9]{3,5}|N\d[A-Z0-9]{1,5})$/.test(r || '');
  }
  /* Photo of this aircraft? u = page of the photo, t = model code, r = registration if the search was made with it. */
  /* reg = registration of the aircraft: if the caption carries it and names the right manufacturer it is the right one, even when the model is written differently; unless it clearly names another model (reassigned registration). */
  function photo(u, t, r, reg) {
    if (r != null && !civilian(r)) return false;
    if (!t) return true;
    var s = legend(u);
    if (!s) return false;
    if (VAGUE_TYPES.test(t) || gate(s, t)) return true;
    if (!civilian(reg) || (s + '-').indexOf(flatten(reg) + '-') !== 0) return false;
    var c = '-' + net(s) + '-';
    if (
      !marks(t).some(function (w) {
        return c.indexOf('-' + w + '-') >= 0;
      })
    )
      return false;
    for (var k in GLO) if (k !== t && !VAGUE_TYPES.test(k) && note(net(s), k) >= 100) return false;
    return true;
  }
  /* Image found by search: the title must name the model. */
  function titleMatches(title, type) {
    if (!type) return true;
    if (typeof FAM !== 'undefined' && FAM[type]) {
      var m = {
        ULAC: 'ultralight|ulm|microlight',
        GLID: 'glider|sailplane|planeur',
        GLIM: 'motor-?glider|motorglider|motorsegler',
        BALL: 'hot-air|balloon|montgolfiere',
        SHIP: 'airship|zeppelin|blimp',
        GYRO: 'autogyro|gyrocopter|gyroplane|autogire',
        UHEL: 'mini-500|ultralight-helicopter',
        PARA: 'paramotor|powered-paraglid|paramoteur',
        DRON: 'quadcopter|drone',
      }[type];
      return !!m && new RegExp('(^|-)(' + m + ')').test(flatten(title));
    }
    return gate(flatten(title), type, 1);
  }
  /* Image found by search: the title names the model, the categories are about an aircraft, and it is seen from outside (never an eclipse for the Eclipse jet, nor a cockpit). */
  var INDOORS =
      /logo|cabin|interior|\bseat|cockpit|scale model|lounge|\bmap\b|users|crew|drawing|3-view|line art|diagram|schema|esquema|instrument|dashboard|panel|wreck|crash|accident|dismantl|scrap|report|undercarriage|landing gear|chassis|fahrwerk|propeller|\bengine|nose art|information board|plaque|overhead|museum display case|\.(svg|pdf|tiff?|ogv|webm|gif)$/i,
    VOLE =
      /aircraft|airplane|aeroplane|helicopter|rotorcraft|autogyro|gyrocopter|glider|sailplane|registration|airport|airfield|aerodrome|aviation|air ?show|air force|airlines|flugzeug|avion|aircraft in flight/i;
  function captionView(n, cat, t) {
    cat = String(cat || '').replace(/<[^>]*>/g, '');
    return (
      !INDOORS.test(n) &&
      titleMatches(String(n).replace(/^File:/, ''), t) &&
      VOLE.test(cat) &&
      !/interiors?|cockpits?|cabins|undercarriage|landing gear|instrument panel|crashes|wrecks|swastika|\bbirds?\b|storks|animals|trees|insects|\bships\b|locomotives|automobiles/i.test(
        cat,
      )
    );
  }
  return {
    captionView: captionView,
    expr: expr,
    photo: photo,
    titleMatches: titleMatches,
    civilian: civilian,
    motif: motif,
    marks: marks,
    note: note,
    flatten: flatten,
    gate: gate,
    legend: legend,
  };
})();

/* Pictures and 3D models the user reported as wrong: never shown again, the next source takes over. A model redone since (another fingerprint) comes back. */
var Rejected = (function () {
  var STORAGE_KEY = 'zn.non',
    rejected = { i: {}, m: {} };
  try {
    rejected = Object.assign(rejected, JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'));
  } catch (e) {}
  function key(u) {
    return String(u || '')
      .split('?')[0]
      .split('/')
      .pop()
      .replace(/^\d+px-/, '')
      .replace(/_(280|200|t|o)\.jpg$/, '');
  }
  function keep() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rejected));
    } catch (e) {}
  }
  function sha(t, F) {
    var m = MODELS[t];
    return (m && F['x3d/' + m.x + '.glb'] && F['x3d/' + m.x + '.glb'].sha) || '';
  }
  return {
    image: function (u) {
      var k = key(u);
      if (k) {
        rejected.i[k] = 1;
        keep();
      }
    },
    non: function (u) {
      return !!rejected.i[key(u)];
    },
    modelRejected: function (t, F) {
      rejected.m[t] = sha(t, F || {});
      keep();
      delete MODELS[t];
    },
    byRarity: function (F) {
      Object.keys(rejected.m).forEach(function (t) {
        if (MODELS[t] && rejected.m[t] === sha(t, F || {})) delete MODELS[t];
      });
    },
    n: function () {
      return Object.keys(rejected.i).length + Object.keys(rejected.m).length;
    },
    empty: function () {
      rejected = { i: {}, m: {} };
      keep();
    },
  };
})();
