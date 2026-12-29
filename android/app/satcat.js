/* Registry of space objects: real launch, country, orbit and state, from CelesTrak (SATCAT, "visual" group: the same as the orbits, one request a month).
   SatNOGS DB adds the operator, when it knows it. */
var Satcat = (function () {
  var K = 'satcat',
    T = {},
    lu = 0;
  var P = {
    US: 'United States',
    CIS: 'Former USSR',
    PRC: 'China',
    FR: 'France',
    ESA: 'Europe (ESA)',
    JPN: 'Japan',
    IND: 'India',
    ISRO: 'India',
    GER: 'Germany',
    IT: 'Italy',
    UK: 'United Kingdom',
    CA: 'Canada',
    ISS: 'International',
    EUME: 'Europe (Eumetsat)',
    KOR: 'South Korea',
    SKOR: 'South Korea',
    NKOR: 'North Korea',
    ISRA: 'Israel',
    BRAZ: 'Brazil',
    CHBZ: 'China and Brazil',
    SPN: 'Spain',
    TURK: 'Türkiye',
    UAE: 'United Arab Emirates',
    KAZ: 'Kazakhstan',
    UKR: 'Ukraine',
    ARGN: 'Argentina',
    AUS: 'Australia',
    IRAN: 'Iran',
    GLOB: 'Globalstar',
    IRID: 'Iridium',
    ORB: 'Orbcomm',
    SAUD: 'Saudi Arabia',
    FRIT: 'France and Italy',
    FGER: 'France and Germany',
    SWED: 'Sweden',
    NOR: 'Norway',
    FIN: 'Finland',
    POL: 'Poland',
    EGYP: 'Egypt',
    SEAL: 'Sea Launch',
  };
  var L = {
    AFETR: 'Cape Canaveral',
    AFWTR: 'Vandenberg, California',
    TYMSC: 'Baikonur',
    PLMSC: 'Plessetsk',
    FRGUI: 'Kourou, French Guiana',
    TAISC: 'Taiyuan, China',
    JSC: 'Jiuquan, China',
    XICLF: 'Xichang, China',
    WSC: 'Wenchang, China',
    TANSC: 'Tanegashima, Japan',
    KSCUT: 'Uchinoura, Japan',
    SRILR: 'Sriharikota, India',
    WLPIS: 'Wallops, Virginia',
    RLLB: 'Mahia, New Zealand',
    VOSTO: 'Vostochny',
    SVOBO: 'Svobodny',
    KYMSC: 'Kapustin Yar',
    DLS: 'Dombarovsky',
    SEAL: 'An offshore platform',
    NSC: 'Naro, South Korea',
    KODAK: 'Kodiak, Alaska',
    STARB: 'Starbase, Texas',
    YAVNE: 'Palmachim, Israel',
    SEMLS: 'Semnan, Iran',
    YUN: 'Sohae, North Korea',
    SNMLP: 'San Marco, Kenya',
    WOMRA: 'Woomera, Australia',
    ANDSP: 'Andøya, Norway',
  };
  /* Name of the rocket, from the registry name: SL codes are the ones the US military gave to Soviet and Russian rockets. */
  var F = [
    [/^SL-3\b/, 'Vostok'],
    [/^SL-4\b/, 'Soyuz'],
    [/^SL-6\b/, 'Molniya'],
    [/^SL-8\b/, 'Cosmos-3M'],
    [/^SL-11\b/, 'Tsyklon-2'],
    [/^SL-12\b/, 'Proton'],
    [/^SL-14\b/, 'Tsyklon-3'],
    [/^SL-16\b/, 'Zenit-2'],
    [/^SL-19\b/, 'Rokot'],
    [/^SL-24\b/, 'Dnepr'],
    [/^CZ-(\w+)/, 'Long March $1'],
    [/^ARIANE 40/, 'Ariane 4'],
    [/^ARIANE (\d)/, 'Ariane $1'],
    [/^H-2A/, 'H-IIA'],
    [/^H-2/, 'H-II'],
    [/^THOR/, 'Thor'],
    [/^DELTA/, 'Delta'],
    [/^ATLAS/, 'Atlas'],
    [/^TITAN/, 'Titan'],
    [/^FALCON 9/, 'Falcon 9'],
    [/^PSLV/, 'PSLV'],
    [/^GSLV/, 'GSLV'],
    [/^VEGA/, 'Vega'],
    [/^PEGASUS/, 'Pegasus'],
  ];
  function rocket(n) {
    for (var i = 0; i < F.length; i++) {
      var m = F[i][0].exec(n || '');
      if (m) return { n: F[i][1].replace('$1', m[1] || '') };
    }
    return null;
  }
  /* A registry line → [name, country, launch day, site, period, perigee, apogee, state, kind] */
  function shorten(j) {
    var o = {};
    (Array.isArray(j) ? j : []).forEach(function (r) {
      if (r && r.NORAD_CAT_ID)
        o[r.NORAD_CAT_ID] = [
          r.OBJECT_NAME || '',
          r.OWNER || '',
          r.LAUNCH_DATE || '',
          r.LAUNCH_SITE || '',
          +r.PERIOD || 0,
          +r.PERIGEE || 0,
          +r.APOGEE || 0,
          r.OPS_STATUS_CODE || '',
          r.OBJECT_TYPE || '',
        ];
    });
    return o;
  }
  function lire() {
    if (lu) return;
    lu = 1;
    try {
      T = JSON.parse(localStorage.getItem(K) || '{}').o || {};
    } catch (e) {
      T = {};
    }
  }
  function loading(getJ) {
    lire();
    var t = 0;
    try {
      t = JSON.parse(localStorage.getItem(K) || '{}').t || 0;
    } catch (e) {}
    if (Date.now() - t < 30 * 864e5 && Object.keys(T).length) return Promise.resolve();
    return getJ('https://celestrak.org/satcat/records.php?GROUP=visual&FORMAT=JSON')
      .then(function (j) {
        var o = shorten(j);
        if (Object.keys(o).length < 1) return;
        Object.assign(T, o);
        try {
          localStorage.setItem(K, JSON.stringify({ t: Date.now(), o: T }));
        } catch (e) {}
      })
      .catch(function () {});
  }
  function num(id) {
    return String(id || '').replace('sat:', '');
  }
  /* Object that left the list since it was seen: asked for alone. */
  function un(id, getJ) {
    lire();
    var k = num(id);
    if (T[k]) return Promise.resolve(T[k]);
    return getJ('https://celestrak.org/satcat/records.php?CATNR=' + k + '&FORMAT=JSON').then(function (j) {
      var o = shorten(j);
      if (!o[k]) throw 0;
      T[k] = o[k];
      try {
        var s = JSON.parse(localStorage.getItem(K) || '{}');
        localStorage.setItem(K, JSON.stringify({ t: s.t || 0, o: T }));
      } catch (e) {}
      return T[k];
    });
  }
  function fr(n) {
    return Math.round(n).toLocaleString(LOC);
  }
  /* Everything known, in words; nothing when unknown. */
  function info(id, now) {
    lire();
    var r = T[num(id)];
    if (!r) return null;
    now = now || Date.now();
    var d = Date.parse(r[2]),
      an = d ? (now - d) / 31557600000 : 0,
      f = /R\/B/.test(r[0] + r[8]) ? rocket(r[0]) : null,
      country = P[r[1]] || '',
      lieu = L[r[3]] || '';
    var h =
        r[5] && r[6]
          ? r[6] - r[5] < 40
            ? fr(Math.round((r[5] + r[6]) / 20) * 10) + ' km'
            : fr(Math.round(r[5] / 10) * 10) + ' to ' + fr(Math.round(r[6] / 10) * 10) + ' km'
          : '',
      tours = r[4] && an > 0.05 ? (an * 525960) / r[4] : 0,
      stage = /R\/B/.test(r[0] + r[8]),
      statusText = stage
        ? ''
        : {
            '+': 'In service',
            P: 'Partly in service',
            B: 'Backup',
            S: 'In reserve',
            X: 'In service, extended mission',
            '-': 'Out of service',
          }[r[7]] || '';
    var A = [];
    if (f) A.push([f.n, 'rocket']);
    if (d)
      A.push([
        new Date(d).toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
        'launch',
      ]);
    if (lieu) A.push([lieu, 'launch site']);
    if (country) A.push([country, 'country or organisation']);
    if (an >= 1) A.push([Math.floor(an) + (an >= 2 ? ' years' : ' year'), 'in orbit']);
    if (h) A.push([h, 'altitude']);
    /* A low object came down over the years: its number of orbits would be overestimated, so it is not given. */ if (
      tours > 100 &&
      ((r[5] + r[6]) / 2 >= 600 || an < 3)
    )
      A.push([
        fr(tours >= 1e4 ? Math.round(tours / 1e3) * 1e3 : Math.round(tours / 100) * 100),
        'orbits of the Earth, about',
      ]);
    if (statusText) A.push([statusText, 'status']);
    var C = [];
    if (d) C.push([String(new Date(d).getUTCFullYear()), 'launch']);
    if (f && f.n.length < 12) C.push([f.n, 'rocket']);
    else if (country && country.length < 12) C.push([country, 'country']);
    if (an >= 1) C.push([Math.floor(an) + (an >= 2 ? ' years' : ' year'), 'in orbit']);
    if (r[5]) C.push([fr(Math.round((r[5] + r[6]) / 20) * 10) + ' km', 'altitude']);
    return {
      A: A,
      C: C,
      f: f,
      stage: stage,
      sentence: d
        ? (stage ? (f ? 'Rocket: ' + f.n + ', launched' : 'Launched') : 'Launched') +
          ' in ' +
          new Date(d).getUTCFullYear() +
          (lieu ? ', from ' + lieu.replace(/^An /, 'an ').replace(/,.*/, '') : '') +
          '.'
        : '',
    };
  }
  /* Operator, if SatNOGS DB knows it (CC BY-SA 4.0). */
  function operator(id, getJ) {
    var k = 'sn:' + num(id),
      c = null;
    try {
      c = JSON.parse(localStorage.getItem(k));
    } catch (e) {}
    if (c && Date.now() - c.t < 60 * 864e5) return Promise.resolve(c.o);
    return getJ('https://db.satnogs.org/api/satellites/?format=json&norad_cat_id=' + num(id)).then(function (j) {
      var s = (Array.isArray(j) ? j : (j && j.results) || [])[0],
        o = s && s.operator && s.operator !== 'None' ? String(s.operator).slice(0, 60) : '';
      try {
        localStorage.setItem(k, JSON.stringify({ t: Date.now(), o: o }));
      } catch (e) {}
      return o;
    });
  }
  /* Exact registry name: it gives the family, so the right 3D model. */
  function rawText(id) {
    lire();
    var r = T[num(id)];
    return r ? r[0] : '';
  }
  return {
    rawText: rawText,
    loading: loading,
    un: un,
    info: info,
    operatorOf: operator,
    shorten: shorten,
    rocket: rocket,
  };
})();
