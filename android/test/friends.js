// node test/friends.js: two phones and a fake Nostr relay. Checks exchange, encryption, cheers, comparison, image. In French, APP_LANG=en for English.
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path'),
  A = process.env.APPLI || path.join(__dirname, '../build/assets'),
  M = path.join(__dirname, '../published'),
  K = path.join(__dirname, '../.cache/airliners');
let wrongOnes = 0;
const ok = (n, v) => {
  console.log(v ? 'ok' : 'FAILED', n);
  if (!v) wrongOnes++;
};
(async () => {
  const b = await chromium.launch(),
    E = [],
    seenOnes = [];
  const phone = async (name, cardList) => {
    const c = await b.newContext({ viewport: { width: 384, height: 800 }, deviceScaleFactor: 2, locale: 'fr-FR' });
    await c.routeWebSocket(/^wss:/, (ws) => {
      ws.onMessage((m) => {
        const j = JSON.parse(m);
        if (j[0] === 'EVENT') {
          const e = j[1],
            d = (x) => (x.tags.find((t) => t[0] === 'd') || [])[1];
          seenOnes.push(m);
          const i = E.findIndex((x) => x.pubkey === e.pubkey && d(x) === d(e));
          if (i >= 0) {
            if (E[i].created_at <= e.created_at) E[i] = e;
          } else E.push(e);
          ws.send(JSON.stringify(['OK', e.id, true, '']));
        } else if (j[0] === 'REQ') {
          for (const f of j.slice(2))
            E.filter(
              (e) =>
                (!f.authors || f.authors.includes(e.pubkey)) &&
                (!f['#d'] || e.tags.some((t) => t[0] === 'd' && f['#d'].includes(t[1]))) &&
                (!f['#p'] || e.tags.some((t) => t[0] === 'p' && f['#p'].includes(t[1]))),
            ).forEach((e) => ws.send(JSON.stringify(['EVENT', j[1], e])));
          ws.send(JSON.stringify(['EOSE', j[1]]));
        }
      });
    });
    await c.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.host !== 'zenith.local') return r.abort();
      const n = u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname);
      for (const d of [
        process.env.APP_LANG !== 'en' && path.join(A, process.env.APP_LANG || 'fr'),
        A,
        M,
        path.join(K, '..'),
      ])
        if (d && fs.existsSync(path.join(d, n)))
          return r.fulfill({ path: path.join(d, n), contentType: n.endsWith('.js') ? 'text/javascript' : undefined });
      r.fulfill({ status: 404, body: '' });
    });
    const p = await c.newPage();
    p.on('pageerror', (e) => {
      console.log('FAILED', name, e.message, String(e.stack).split('\n').slice(1, 3).join('|'));
      wrongOnes++;
    });
    await p.addInitScript(
      'window.__noGuides=1;window.__cat=' + JSON.stringify(fs.readFileSync(M + '/catalogue.json', 'utf8')),
    );
    await p.addInitScript((cardList) => {
      const Z = () => {},
        t0 = Date.now();
      const J = 864e5,
        D = { t: {}, a: {}, p: {}, s: {}, v: {}, g: {} };
      cardList.forEach(([k, id, n, j, a, e]) => {
        const f = t0 - j * J;
        if (k === 't') {
          D.t[id] = { n, f, l: f + n * 1e6, e: e || 0, d: 0.4, o: { c: (a || 'XXX') + '12', g: 'F-TEST', h: 900 } };
          if (a) {
            D.p[a + '-' + id] = { n, f, l: f };
            D.a[a] = { n, f, l: f };
          }
        } else D.s[id] = { n, f, l: f, name: a, kind: e };
      });
      let cof = '',
        share = [];
      const target = {
        getCfg: () => JSON.stringify({ theme: 'ciel', radius: 25, ver: 33 }),
        getCol: () => JSON.stringify(D),
        setCol: Z,
        health: () => '{"notif":true,"battery":true,"always":true}',
        lastPos: () => 'null',
        takeTarget: () => '',
        tracks: () => '{}',
        inset: () => 40,
        vault: () => localStorage.getItem('cof') || '',
        setVault: (v) => {
          localStorage.setItem('cof', v);
          return true;
        },
        shareImage: (...a) => share.push(a),
        shareText: (t) => share.push([t]),
        phoneLanguage: () => 'fr',
        getModels: () => window.__cat || '',
        rot: () => '',
      };
      target.follow = () => setTimeout(() => window.__loc({ lat: 48.85, lon: 2.35, alt: 60 }), 50);
      window.__part = share;
      window.N = new Proxy(target, { get: (o, k) => (k in o ? o[k] : Z) });
      addEventListener('DOMContentLoaded', () => {
        const w = document.createElement('style');
        w.textContent = '#welcome{display:none!important}';
        document.head.appendChild(w);
      });
    }, cardList);
    await p.goto('https://zenith.local/');
    await p.waitForTimeout(900);
    return p;
  };
  const shot = (p, n) => p.screenshot({ path: '/tmp/ui-' + n + '.png' }),
    handleClick = (p, s) => p.evaluate((s) => document.querySelector(s).click(), s),
    txt = (p) => p.evaluate(() => document.getElementById('po').innerText);
  const cre = async (p, n) => {
    await handleClick(p, '#friends');
    await p.waitForTimeout(300);
    await p.fill('#pn', n);
    await handleClick(p, '#pc');
    await p.waitForTimeout(900);
  };
  const a = await phone('A', [
    ['t', 'A320', 14, 20, 'AFR', 1],
    ['t', 'B738', 9, 18, 'RYR'],
    ['t', 'A388', 1, 2, 'UAE', 4],
    ['t', 'EC35', 4, 6, ''],
    ['t', 'RFAL', 1, 0, ''],
    ['t', 'AT76', 3, 9, 'AFR'],
    ['s', 'sat:25544', 5, 3, 'ISS', 'iss'],
    ['t', 'A20N', 6, 12, 'EZY'],
    ['t', 'B77W', 2, 4, 'AFR'],
    ['t', 'C172', 5, 1, ''],
  ]);
  const z = await phone('B', [
    ['t', 'A320', 3, 25, 'EZY'],
    ['t', 'B738', 2, 10, 'RYR'],
    ['t', 'A400', 1, 1, ''],
    ['t', 'B748', 1, 0, 'CLX'],
    ['t', 'EC35', 1, 8, ''],
    ['s', 'sat:20580', 1, 2, 'Télescope Hubble', 'hubble'],
  ]);
  await handleClick(a, '#friends');
  await a.waitForTimeout(400);
  await shot(a, 'p-debut');
  await handleClick(a, '#friends');
  await cre(a, 'Léo');
  await shot(a, 'p-seul');
  await cre(z, 'Max');
  await handleClick(a, '[data-friend=""]');
  await a.waitForTimeout(200);
  await handleClick(a, '[data-act=avc]');
  await a.waitForTimeout(400);
  await shot(a, 'p-avatar');
  ok(
    'profile picture: all my cards, even without 3D',
    await a.evaluate(() => {
      const n = Friends.list(Friends.profil()).length,
        b = document.querySelectorAll('[data-av]').length;
      return (
        n > 0 && n === b && [...document.querySelectorAll('[data-av] .crest')].every((e) => e.querySelector('img,svg'))
      );
    }),
  );
  await handleClick(a, '[data-av="t|C172"]');
  await a.waitForTimeout(900);
  await shot(a, 'p-moi');
  await a.evaluate(() => Friends.back());
  await a.waitForTimeout(200);
  await handleClick(a, '[data-act=lien]');
  await a.waitForTimeout(300);
  await shot(a, 'p-lien');
  const L = await a.evaluate(() => {
    document.querySelector('#pe').click();
    return __part[0][0];
  });
  ok('link sent ' + L.length, /https:\/\/\S+#p\/[\w-]{64}\/L%C3%A9o$/.test(L));
  await z.evaluate((l) => Friends.linkTo(l.match(/https\S+/)[0]), L);
  await z.waitForTimeout(1200);
  let t = await txt(z);
  ok(
    'profile received and decrypted',
    /10 /.test(t) && /Léo/.test(await z.evaluate(() => document.querySelector('#po h2').getAttribute('aria-label'))),
  );
  await shot(z, 'p-ami');
  ok(
    'profile picture received',
    await z.evaluate(() => /C172|c172/i.test(document.querySelector('.pfl .crest img').src)),
  );
  await handleClick(z, '[data-view=cmp]');
  await z.waitForTimeout(400);
  await z.screenshot({ path: '/tmp/ui-p-cmp.png' });
  t = await txt(z);
  ok(
    'comparaison',
    process.env.APP_LANG ? /Léo has it/.test(t) : /Léo l’a, pas toi\s*7/.test(t) && /Toi seul l’as\s*3/.test(t),
  );
  await z.evaluate(() => Friends.back());
  await z.waitForTimeout(300);
  await shot(z, 'p-accueil');
  ok('feed and ranking', /RFAL|Rafale/.test(await txt(z)) && /Max/.test(await txt(z)));
  await handleClick(z, '.qbra');
  await z.waitForTimeout(2200);
  await handleClick(z, '.qfil .qfi');
  await z.waitForTimeout(400);
  await shot(z, 'p-carte');
  await a.evaluate(() => {
    Friends.close();
    return Friends.readAgain();
  });
  ok("badge at Léo's", await a.evaluate(() => +document.getElementById('friends').dataset.n >= 1));
  await handleClick(a, '#friends');
  await a.waitForTimeout(500);
  t = await txt(a);
  ok(
    'Max opened the invitation: a friend of Léo too, cheer received',
    /Max/.test(t) && (process.env.APP_LANG ? /well done/ : /te dit bravo/).test(t),
  );
  await shot(a, 'p-bravo');
  const cheer = process.env.APP_LANG ? /says well done/ : /te dit bravo/;
  await a.evaluate(() => Friends.readAgain());
  await a.waitForTimeout(600);
  ok('cheer still there while the page is open', cheer.test(await txt(a)));
  await a.evaluate(() => Friends.close());
  await handleClick(a, '#friends');
  await a.waitForTimeout(500);
  ok('cheer gone once seen', !cheer.test(await txt(a)));
  ok(
    'friends on both sides, nothing to accept',
    await a.evaluate(() => !document.querySelector('[data-yes]') && Friends.all().length === 1),
  );
  await handleClick(a, '[data-friend]:not([data-friend=""])');
  await a.waitForTimeout(600);
  ok('and their cards are there', /A400|Hubble/.test(await txt(a)));
  /* Circuits of the Island: my time travels in my profile, a challenge in the encrypted word. */
  {
    await a.evaluate(() => {
      Col.game().rc = { 'C172|1': 47.2 };
      Friends.challenge(Friends.all()[0].p, 'C172', 1, 47.2);
      return Friends.publishProfile(true);
    });
    await a.waitForTimeout(1500);
    await z.evaluate(() => Friends.readAgain());
    await z.waitForTimeout(1500);
    const seen = await z.evaluate(() => [Friends.timesOf('C172', 1), Friends.challenges()]);
    ok('time of a friend on a circuit ' + JSON.stringify(seen[0]), seen[0].length === 1 && seen[0][0].t === 47.2);
    const island = {
      v: 1,
      name: 'Skerry',
      cn: '',
      co: ['#ffffff', '#a8233a', '#123440', '#123440'],
      run: [6, -62, 104, 52],
      land: 'AA==',
      things: [
        ['bench', 3, 4, 0, 1, 1, 0, 0],
        ['<b>', 3, 4, 0, 1, 1, 0, 0],
      ],
    };
    await a.evaluate((o) => Friends.publishIsland(o), island);
    const visited = await z.evaluate(() => Friends.islandOf(Friends.all()[0].p));
    ok('island of a friend, checked', visited && visited.name === 'Skerry' && visited.things.length === 1);
    const given = await a.evaluate(() => [1, 2].map(() => Friends.offer(Friends.all()[0].p, 'metal', 3)));
    ok('one present a day ' + given, given.join() === 'true,false');
    await a.waitForTimeout(1500);
    await z.evaluate(() => Friends.readAgain());
    await z.waitForTimeout(1500);
    const presents = await z.evaluate(() => {
      const L = Friends.presents();
      L.forEach(Friends.opened);
      return [L.map((g) => g.kind + g.count).join(), Friends.presents().length];
    });
    ok('present received once ' + presents, presents.join() === 'metal3,0');
    ok('challenge of a friend ' + JSON.stringify(seen[1]), seen[1].length === 1 && seen[1][0].c[2] === 47.2);
  }
  /* Relays: the same aircraft above both the same day; another one above a single phone. */
  {
    const flew = (p, L) =>
      p.evaluate(
        (L) => L.forEach(([id, type]) => Col.plane({ id, type, call: 'AFR9', reg: 'F-RELAY' }, Date.now())),
        L,
      );
    await flew(a, [
      ['3c4a11', 'A320'],
      ['3c4a12', 'B738'],
    ]);
    await flew(z, [
      ['3c4a11', 'A320'],
      ['3c4a13', 'EC35'],
    ]);
    const relays = (p) => p.evaluate(() => (Col.game().rl || []).map((r) => r.t + ' ' + r.n).join());
    for (const p of [a, z]) {
      await p.evaluate(() => {
        Friends.close();
        Friends.open();
      });
      await p.waitForTimeout(300);
    }
    await handleClick(a, '[data-act=relays]');
    await handleClick(a, '[data-act=rel]');
    await a.waitForTimeout(1500);
    await z.evaluate(() => Friends.readAgain());
    ok('no relay while a single one plays', (await relays(z)) === '' && (await relays(a)) === '');
    await a.waitForTimeout(1100);
    await handleClick(z, '[data-act=relays]');
    await handleClick(z, '[data-act=rel]');
    await z.waitForTimeout(1500);
    await a.evaluate(() => Friends.readAgain());
    await z.evaluate(() => Friends.readAgain());
    ok(
      'relay on both sides, only the common aircraft: ' + (await relays(a)) + ' / ' + (await relays(z)),
      (await relays(a)) === 'A320 Max' && (await relays(z)) === 'A320 Léo',
    );
    ok('version of the card', await z.evaluate(() => !!(Col.get('t', 'A320').e & 256)));
    await a.evaluate(() => {
      Friends.close();
      Friends.open();
    });
    await a.waitForTimeout(300);
    await shot(a, 'p-relays');
  }
  await a.evaluate(() => {
    Friends.close();
    Friends.reveal('t', 'A388');
  });
  await a.waitForTimeout(500);
  await shot(a, 'p-image');
  await a.evaluate(() => document.querySelector('#ae').click());
  ok(
    'picture framed',
    await a.evaluate(() => {
      const q = __part[__part.length - 1];
      return q.length === 5 && q[2] === 768 && q[3] === 960 && /t%7CA388$/.test(q[4]);
    }),
  );
  await a.evaluate(() => {
    Friends.back();
    Friends.revealWindow();
  });
  await a.waitForTimeout(500);
  await shot(a, 'p-vitrine');
  const R = seenOnes.join();
  ok(
    'nothing readable on the relay',
    !/Léo|F-TEST|F-RELAY|3c4a1\d|(?<![A-Za-z0-9+\/=])(Max|A320|A388)(?![A-Za-z0-9+\/=])/.test(
      R,
    ) /* a whole word: in an encrypted text these letters can follow each other by chance */,
  );
  const P = await a.evaluate(() => JSON.stringify(Friends.profil()));
  ok('ni immatriculation, ni distance, ni heure', !/F-TEST|\d{13}|0\.4/.test(P));
  const wrong = JSON.parse(seenOnes[0])[1];
  const k = await a.evaluate(async (e) => {
    e.content = 'x' + e.content;
    const w = Relays.U;
    return true;
  }, wrong);
  await z.evaluate(() => {
    const s = document.querySelector('#po').scrollWidth;
    return s;
  });
  for (const p of [a, z])
    ok('nothing sticks out', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await z.evaluate(() => {
    document.querySelector('#hangar').click();
  });
  await z.waitForTimeout(300);
  await z.evaluate(() => document.querySelector('[data-go=type][data-v=A400]').click());
  await z.waitForTimeout(700);
  await z.evaluate(() => {
    const b = document.querySelector('.vca');
    b && b.scrollIntoView({ block: 'center' });
  });
  await z.waitForTimeout(300);
  await shot(z, 'p-voir');
  /* the web page opened by the link */
  {
    const c = await b.newContext({
      viewport: { width: 384, height: 900 },
      deviceScaleFactor: 2,
      locale: process.env.APP_LANG === 'en' ? 'en-GB' : 'fr-FR',
    });
    await c.routeWebSocket(/^wss:/, (ws) =>
      ws.onMessage((m) => {
        const j = JSON.parse(m);
        if (j[0] === 'REQ') {
          E.filter((e) => j[2].authors.includes(e.pubkey)).forEach((e) => ws.send(JSON.stringify(['EVENT', j[1], e])));
          ws.send(JSON.stringify(['EOSE', j[1]]));
        }
      }),
    );
    await c.route('**/*', (r) => {
      const u = new URL(r.request().url()),
        d =
          u.host === 'raw.githubusercontent.com'
            ? [
                u.pathname
                  .replace('/nicolas-dev-toolbox/zenith/main/app/', A + '/')
                  .replace('/nicolas-dev-toolbox/zenith/main/', M + '/'),
              ]
            : [path.join(__dirname, '../../docs', u.pathname.endsWith('/') ? 'index.html' : path.basename(u.pathname))];
      fs.existsSync(d[0]) ? r.fulfill({ path: d[0] }) : r.fulfill({ status: 404, body: '' });
    });
    const w = await c.newPage();
    w.on('pageerror', (e) => {
      console.log('FAILED web', e.message);
      wrongOnes++;
    });
    await w.goto(L.match(/https\S+/)[0] + '/t%7CRFAL');
    await w.waitForTimeout(1500);
    ok('web page of the link', /Caught by Léo/.test(await w.innerText('body')));
    await shot(w, 'p-web');
  }
  /* Forecasts: Léo challenges Max, Max answers, the day goes by, the closest wins. */
  {
    const DAY = 864e5,
      later = (days) =>
        Promise.all(
          [a, z].map((p) =>
            p.evaluate((t) => {
              const real = (window.__realNow = window.__realNow || Date.now);
              Date.now = () => real() + t;
            }, days * DAY),
          ),
        ),
      flies = (p, n) =>
        p.evaluate((n) => {
          for (let i = 0; i < n; i++)
            Col.plane({ id: 'fc' + i, type: 'A320', call: 'AFR9', reg: 'F-FC' + i }, Date.now());
        }, n),
      home = (p) =>
        p.evaluate(() => {
          Friends.close();
          Friends.open();
        }),
      read = async (p) => {
        await p.evaluate(() => Friends.readAgain());
        await p.waitForTimeout(1500);
        await home(p);
        await p.waitForTimeout(300);
        await p.evaluate(() =>
          document.querySelector('[data-fc=yes],[data-fc=home]').scrollIntoView({ block: 'center' }),
        );
      },
      bets = (p) =>
        p.evaluate(() => (Friends.statusText().S.pr || []).map((f) => [f.t, f.g, f.r, f.w || ''].join(' ')).join());
    await read(a);
    await handleClick(a, '[data-fc=home]');
    await a.waitForTimeout(300);
    await shot(a, 'p-forecast-home');
    await handleClick(a, '[data-fc=new]');
    await a.waitForTimeout(300);
    await shot(a, 'p-forecast-model');
    await handleClick(a, '[data-t=A320]');
    await a.waitForTimeout(300);
    await a.fill('#fcv', '7');
    await handleClick(a, '[data-fc=more]');
    await shot(a, 'p-forecast-guess');
    await handleClick(a, '[data-fc=send]');
    await a.waitForTimeout(1500);
    await read(z);
    ok('challenge received', await z.evaluate(() => !!document.querySelector('[data-fc=yes]')));
    await shot(z, 'p-forecast-invitation');
    ok(
      'the guess of Léo stays sealed',
      !(await z.evaluate(() => /"g":8/.test(JSON.stringify(Friends.statusText().D)))),
    );
    await handleClick(z, '[data-fc=yes]');
    await z.waitForTimeout(300);
    await z.fill('#fcv', '30');
    await handleClick(z, '[data-fc=send]');
    await z.waitForTimeout(1500);
    await read(a);
    await a.evaluate(() => (document.getElementById('toast').hidden = true));
    await shot(a, 'p-forecast-ready');
    await later(1);
    await flies(a, 10);
    await flies(z, 10);
    await later(2);
    for (const p of [a, z, a, z]) await read(p);
    const L = [await bets(a), await bets(z)];
    ok(
      'ten flew: eight said wins, thirty loses ' + L.join(' / '),
      L[0] === 'A320 8 10 won' && L[1] === 'A320 30 10 lost',
    );
    ok(
      'version for the winner only',
      (await a.evaluate(() => !!(Col.get('t', 'A320').e & 512))) &&
        !(await z.evaluate(() => !!(Col.get('t', 'A320').e & 512))),
    );
    await shot(a, 'p-forecast-end');
    await handleClick(a, '[data-fc=home]');
    await a.waitForTimeout(300);
    await shot(a, 'p-forecast-won');
  }
  await b.close();
  console.log(wrongOnes ? wrongOnes + ' FAILED' : 'ALL GREEN');
  process.exit(wrongOnes ? 1 : 0);
})();
