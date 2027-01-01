/* Page opened by a friend's link: reads the profile on public relays, decrypts it here (the key is in the link, after the #, and is never sent) and shows the showcase. */
(function () {
  var z = document.getElementById('z'),
    RAW = 'https://raw.githubusercontent.com/nicolas-dev-toolbox/zenith/main/',
    DL = 'https://github.com/nicolas-dev-toolbox/zenith/releases';
  var LEVELS = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic'];
  function e(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return '&#' + c.charCodeAt(0) + ';';
    });
  }
  function cardHtml(c) {
    var n = Math.min(6, Math.max(1, c[2] | 0)),
      i = /^[a-z]+\/[A-Za-z0-9_-]{1,40}\.webp$/.test(c[1]) ? c[1] : '';
    return (
      '<div class="kc z' +
      n +
      '"><span class="im">' +
      (i
        ? '<img alt="" src="' + RAW + 'android/app/' + i + '" onerror="this.onerror=null;this.src=\'' + RAW + i + '\'">'
        : '') +
      '</span><i>' +
      LEVELS[n] +
      '</i><b>' +
      e(String(c[0]).slice(0, 60)) +
      '</b></div>'
    );
  }
  var IOS = /iPhone|iPod/.test(navigator.userAgent),
    app = IOS
      ? '<a class="b" href="https://github.com/nicolas-dev-toolbox/zenith/blob/main/ios/README.md">Get Zénith on iPhone</a>'
      : '<a class="b" href="' + DL + '">Get Zénith (Android)</a>',
    aboutText =
      '<p class="m" style="margin-top:22px">Zénith turns the planes, helicopters, satellites and balloons that really pass above you into cards. Free, no ads, no account.</p>';
  var HEADER = '<header><img src="logo.png" alt="">Zénith</header>',
    GIT = 'https://github.com/nicolas-dev-toolbox/zenith',
    IM = 'img/en/';
  function te(n, a) {
    return '<img class="te" loading="lazy" width="384" height="800" src="' + IM + n + '.webp" alt="' + a + '">';
  }
  /* Home page, without a friend's link. */
  function homePage() {
    document.body.className = '';
    var R = ['Mythic', 'Legendary', 'Epic', 'Rare', 'Uncommon', 'Common'],
      bt =
        '<div class="bt"><a href="' +
        DL +
        '/latest">Download for Android</a><a href="' +
        GIT +
        '/blob/main/ios/README.md">iPhone (trial)</a><a href="' +
        GIT +
        '">See the code</a></div>',
      an = [-25, -15, -5, 5, 15, 25];
    z.className = 'ac';
    z.innerHTML =
      HEADER +
      '<section class="he"><h1>What flies over you becomes a card</h1><p>Planes, helicopters, satellites, weather balloons, even shooting stars. If they really cross your sky, they are yours.</p>' +
      bt +
      '<div class="ev">' +
      an
        .map(function (a, i) {
          return '<img src="' + IM + 'c' + (i + 1) + '.webp" style="--r:' + a + 'deg" alt="">';
        })
        .join('') +
      '</div></section>' +
      '<section class="se"><video class="film" src="img/demo.mp4" poster="img/demo.jpg" width="880" height="640" autoplay muted loop playsinline controls aria-label="The app in forty seconds: an Airbus passes, the phone finds it in the sky, its pack is opened, then two airlines, a helicopter, the Space Station, a weather balloon, a flight over the island, the friends, the world map and the five themes"></video></section>' +
      '<section class="se du">' +
      te('s2', 'The sky screen: a plane and its route') +
      '<div><h2>You live your day, Zénith looks up</h2><p>The app watches a 25 km circle around you, even when it is closed. It tells you which plane is passing, where it comes from, where it goes, and which way to look.</p><p>No random draws, nothing to buy: to get a card, the aircraft has to come by.</p></div></section>' +
      '<section class="se"><h2>The rarer it is, the higher you go</h2><p>Six levels, from the mist up to space, worked out from the aircraft flying all over the world.</p><div class="ra" tabindex="0">' +
      [6, 5, 4, 3, 2, 1]
        .map(function (n, i) {
          return (
            '<img class="ca" loading="lazy" width="264" height="388" src="' +
            IM +
            'c' +
            n +
            '.webp" alt="' +
            R[i] +
            '">'
          );
        })
        .join('') +
      '</div></section>' +
      '<section class="se du iv"><div class="ra duo">' +
      te('f1', 'The Space Station above the Earth') +
      te('f3', 'A Boeing 777 at sunset') +
      '</div><div><h2>Turn it in 3D, in its own sky</h2><p>Spin the aircraft with a finger. Change the sky: sunset, storm or night for planes, orbit, northern lights or the Milky Way for satellites.</p><p>Always the right picture: the colours of the airline that really flew over you, or a photo of that very aircraft. Never a lookalike.</p></div></section>' +
      '<section class="se"><h2>Every day, something to try</h2><p>Pick a squadron of five cards and see which ones fly today. Keep an aircraft in the ring of the finder, outdoors, and it confirms that you really saw it. Name a model from its shape: those you miss come back. In the evening, look at your day: the busiest hour, the rarest, the closest. When a month ends, its summary is ready to share. Collect the fleet of an airline, one registration after another.</p><div class="ra" tabindex="0">' +
      te('day', 'Your day, hour by hour') +
      te('summary', 'The summary of the month') +
      te('squadron', 'The squadron of the day') +
      te('finder', 'An Airbus held in the ring of the finder, confirmed') +
      te('guess', 'Which model is this shape?') +
      te('fleets', 'The fleets, airline by airline') +
      '</div></section>' +
      '<section class="se"><h2>An island to fly your own cards</h2><p>A 3D game around the collection: bring in the aircraft of your cards, paint them in the colours of your airline, fly them, race your friends on five timed circuits, send them to real cities, build your island. What really passes above you drops parcels there.</p><div class="ra" tabindex="0">' +
      te('island-fleet', 'My fleet, with the aircraft of the cards') +
      te('island-race', 'A timed circuit in a Cessna, above the sea') +
      te('island-hangar', 'The hangar of the airline') +
      te('island-build', 'Building the island') +
      '</div></section>' +
      '<section class="se"><h2>A world map that fills up as you travel</h2><p>The first aircraft that passes above you in a new region lights it up on the map and leaves a stamp: the region itself, seen by satellite, cut along its borders. There are more than four thousand of them.</p><div class="ra" tabindex="0">' +
      te('logbook-world', 'The map of the world with eight regions found') +
      te('logbook-country', 'The United States, two regions out of 51') +
      te('logbook-stamps', 'Stamps of Texas, Hokkaido, California and Bahia') +
      '</div></section>' +
      '<section class="se"><h2>When night falls, look further</h2><p>Shooting stars, fireballs, comets, asteroids that pass closer than the Moon. They count if they really crossed your sky, and the asteroids have shapes measured by NASA.</p><div class="ra" tabindex="0">' +
      te('asteroid', 'An asteroid that passed closer than the Moon') +
      te('comet', 'A comet and its two tails') +
      te('fireball', 'A fireball breaking up') +
      '</div></section>' +
      '<section class="se du">' +
      te('forecast', 'How many times will this Airbus pass above you?') +
      '<div><h2>Challenge a friend</h2><p>You both have the same aircraft. How many times will it pass above you tomorrow? Each guesses for their own sky, and the closest wins a special version of the card. The other loses nothing.</p><p>And when the same aircraft flies over both of you on the same day, you share a relay.</p></div></section>' +
      '<section class="se du iv">' +
      te('showcase', 'A showcase of nine cards') +
      '<div><h2>Show your friends your showcase</h2><p>Arrange your nine best cards, send your link, compare. Who caught what, and who got it first.</p><p>No account. Your profile is encrypted, and your position is never part of it.</p></div></section>' +
      '<section class="se"><h2>Five ways to look at the sky</h2><p>A map, a poster, a radar, a boarding pass, a cabin window.</p><div class="ra" tabindex="0">' +
      [1, 2, 3, 4, 5]
        .map(function (n) {
          return te('s' + n, '');
        })
        .join('') +
      '</div></section>' +
      '<section class="pi"><h2>Look up</h2>' +
      bt +
      '<small>Android 8 or later, in seven languages. Free, no ads, open source under the GPL. 3D models keep their authors’ licence: <a href="' +
      GIT +
      '/blob/main/CREDITS.md">credits</a>. Independent project, not affiliated with the airlines shown.</small><small>You can help: <a href="' +
      GIT +
      '/blob/main/CONTRIBUTING.md">translate, report a wrong picture, add a model, write code</a>.</small></section>';
  }
  function va() {
    var m = /^#p\/([\w-]{64})(?:\/([^\/]*))?(?:\/([^\/]*))?$/.exec(location.hash);
    if (!m) return homePage();
    document.body.className = 'p';
    z.className = '';
    var u = Relays.de64(m[1]),
      p = Nobl.hex(u.subarray(0, 32)),
      K = Relays.b64(u.slice(32)),
      nom = '',
      oneItem = '';
    try {
      nom = decodeURIComponent(m[2] || '').slice(0, 20);
      oneItem = decodeURIComponent(m[3] || '');
    } catch (x) {}
    var card = oneItem ? '/' + encodeURIComponent(oneItem) : '';
    var openIt =
      '<a class="b s" href="' +
      (IOS
        ? 'zenith://p/' + m[1] + '/' + encodeURIComponent(nom) + card
        : 'intent://p/' +
          m[1] +
          '/' +
          encodeURIComponent(nom) +
          card +
          '#Intent;scheme=zenith;package=app.zenith;S.browser_fallback_url=' +
          encodeURIComponent(DL) +
          ';end') +
      '">' +
      (oneItem ? 'I have Zénith: follow ' + e(nom || 'this profile') : 'Open the invitation') +
      '</a>';
    /* A link without a card is an invitation: it makes two friends, and shows nothing else. */
    if (!oneItem) {
      z.innerHTML =
        HEADER +
        '<h1>' +
        e(nom || 'A friend') +
        ' wants to be your friend</h1><p class="m">Open the invitation in Zénith and you are friends on both phones.</p>' +
        openIt +
        '<p class="m">Not installed yet? Get Zénith, then open this link again.</p>' +
        app;
      document.title = (nom || 'A friend') + ', Zénith';
      return;
    }
    z.innerHTML = HEADER + '<h1>' + e(nom || 'Zénith') + '</h1><p class="m" role="status">Looking for the profile…</p>';
    Relays.lit([{ kinds: [Relays.EVENT_KIND], authors: [p], '#d': ['zenith'] }])
      .then(function (R) {
        var v = R.L.filter(function (v) {
          return v.pubkey === p && Relays.userName(v) === 'zenith';
        })[0];
        if (!v) throw 0;
        return Relays.decryptText(K, v.content);
      })
      .then(function (o) {
        var X = o.x || {},
          V = (o.vt || [])
            .map(function (k) {
              return X[k];
            })
            .filter(Array.isArray),
          D = Object.keys(X)
            .filter(function (k) {
              return (o.vt || []).indexOf(k) < 0;
            })
            .map(function (k) {
              return X[k];
            })
            .filter(Array.isArray),
          c = X[oneItem],
          n = Object.keys(o.t || {}).length + Object.keys(o.s || {}).length;
        nom = String(o.n || nom).slice(0, 20);
        z.innerHTML =
          HEADER +
          '<h1>' +
          (c ? 'Caught by ' : '') +
          e(nom) +
          '</h1><p class="m">' +
          n +
          ' cards, ' +
          (+o.pt || 0).toLocaleString('en') +
          ' points</p>' +
          (c ? '<div class="une">' + cardHtml(c) + '</div>' : '') +
          (V.length ? '<h2>Showcase</h2><div class="g">' + V.map(cardHtml).join('') + '</div>' : '') +
          (D.length ? '<h2>Latest finds</h2><div class="g">' + D.slice(0, 9).map(cardHtml).join('') + '</div>' : '') +
          aboutText +
          app +
          openIt;
        document.title = nom + ', Zénith';
      })
      .catch(function () {
        z.innerHTML =
          HEADER +
          '<h1>' +
          e(nom || 'Zénith') +
          '</h1><p class="m">Profile not found for now. The link may have changed, or the relays are not answering.</p>' +
          aboutText +
          app +
          openIt;
      });
  }
  addEventListener('hashchange', va);
  va();
})();
