module.exports = {
  title: 'Points, sorts, filters, challenges, staging of each level',
  async run({ openPage, ok, bad, snap, overlaps }) {
    const q = await openPage({ alerts: true }, () => {
      __m.air = 'empty';
      if (localStorage.getItem('jeuok')) return;
      localStorage.setItem('jeuok', '1');
      const t = {},
        n = Date.now();
      const D = {
        r: 3,
        t: {},
        a: {},
        p: {},
        s: { 'sat:25544': { n: 2, f: 5, l: n - 9e7, name: 'ISS', kind: 'iss' } },
        v: {},
      };
      [
        'A318',
        'A319',
        'A320',
        'A321',
        'A19N',
        'A20N',
        'A21N',
        'B738',
        'A388',
        'RFAL',
        'GLF6',
        'EC35',
        'C172',
        'B744',
        'A225',
      ].forEach((k, i) => (D.t[k] = { n: i + 1, f: n - i * 9e6, l: n - i * 8e6 }));
      ['EZY', 'RYR', 'UAE', 'AFR'].forEach((k, i) => (D.a[k] = { n: i + 1, f: n, l: n - i * 8e6 }));
      D.v = {
        a1: { n: 1, l: n - 1e3, t: n, type: 'A388', call: 'UAE73', reg: 'A6-EVB' },
        a2: { n: 4, l: n - 5 * 864e5, t: n, type: 'A320', call: 'EZY1', reg: 'G-X' },
      };
      localStorage.setItem('col', JSON.stringify(D));
    });
    const T = () => q.locator('#hg').innerText();
    ok(
      'old collection: points, nothing to reveal, silent notices ' +
        (await q.evaluate(() => JSON.stringify(Game.file().slice(0, 5)))),
      await q.evaluate(
        () => Game.points() > 1500 && Game.file().every((x) => x.id === 'ZZZZ' && Game.r('t', 'ZZZZ') === 1),
      ),
    );
    await q.evaluate(() => Game.empty(Game.file()));
    await q.evaluate(() => {
      if (!document.getElementById('hg').hidden) Hangar.close();
    });
    await q.click('#hangar');
    await q.waitForTimeout(300);
    ok('my level', /Niveau \d+/.test((await T()).replace(/[\s\u202f\u00a0]+/g, ' ')));
    await snap(q, 'jeu-hangar');
    {
      const c = await overlaps(q, '#hr .kc');
      ok('cards of the Hangar: nothing overlaps ' + c.slice(0, 4), !c.length);
    }
    {
      ok(
        'no Airlines category any more',
        !/Compagnies/.test(await T()) && (await q.locator('#hs button').count()) === 4,
      );
      const goodOnes = { L: 'A320', M: 'RFAL', H: 'EC35', A: 'GLF6', G: 'C172', S: 'sat:25544|iss' };
      for (const g in goodOnes) {
        await q.locator('[data-g=' + g + ']').click();
        await q.waitForTimeout(250);
        const v = await q.evaluate(() => [...document.querySelectorAll('#hr .hr')].map((b) => b.dataset.v)),
          c = await overlaps(q, '#hr .kc');
        ok(
          'category ' + g + ' ' + c.slice(0, 3) + ' ' + v.slice(0, 3),
          Object.keys(goodOnes).every((k) => k === g || !v.includes(goodOnes[k])) && !c.length,
        );
        if (/[MHS]/.test(g)) await snap(q, 'cat-' + g);
      }
      ok(
        'each object in its category',
        await q.evaluate(
          (b) =>
            Object.keys(b).every((k) => k === 'S' || Game.cat(b[k], k)) &&
            Game.cat('NH90', 'M') &&
            Game.cat('NH90', 'H') &&
            !Game.cat('NH90', 'L'),
          goodOnes,
        ),
      );
      await q.locator('[data-g=""]').click();
      await q.waitForTimeout(200);
    }
    ok(
      'small cards: no figure without an explanation',
      await q.evaluate(() => !document.querySelector('.kc .ct,.kc .nu')),
    );
    ok(
      'badge on each card',
      await q.evaluate(() => [...document.querySelectorAll('#hr .hr')].every((b) => b.querySelector('.rb'))),
    );
    const ids = () => q.evaluate(() => [...document.querySelectorAll('#hr .hr')].map((b) => b.dataset.v));
    const sorting = async (v, k = 'tri') => {
      if (k === 'tri') {
        await q.click('#htr');
        await q.locator('#fs [data-tr="' + v + '"]').click();
      } else {
        await q.click('#hft');
        await q.locator('#fs [data-fk=' + k + '][data-fv="' + v + '"]').click();
        await q.click('[data-fok]');
      }
      await q.waitForTimeout(150);
    };
    ok('overflow', await q.evaluate(() => hg.scrollWidth <= innerWidth));
    await sorting('rare');
    let L = await ids();
    ok(
      'sort by rarity ' + L.slice(0, 6),
      L[0] === 'sat:25544|iss' &&
        L[1] === 'A225' &&
        (await q.evaluate((L) => {
          const r = (v) => {
            const p = v.split('|');
            return p[1] ? Game.r('s', p[0], p[1]) : Game.r('t', v);
          };
          return L.every((t, i) => !i || r(L[i - 1]) >= r(t));
        }, L)) &&
        /Mythique/.test(await T()),
    );
    await snap(q, 'tri-rare');
    await sorting('n');
    ok('sort by passes', (await ids())[0] === 'A225');
    {
      const V = () =>
        q.evaluate(() =>
          [...document.querySelectorAll('#hr .hr')].map((b) => ({ v: b.dataset.v, k: b.classList.contains('lk0') })),
        );
      let a = await V();
      ok(
        'My cards: only cards met, all there',
        a.length === 16 && a.every((x) => !x.k) && /16 cartes sur/.test(await T()),
      );
      await sorting('6', 'r');
      ok(
        'filter visible and removable',
        (await q.evaluate(() => {
          const L = [...document.querySelectorAll('#hr .hr')];
          return (
            L.length === 2 &&
            L.every((b) => {
              const [id, kind] = b.dataset.v.split('|');
              return Game.r(kind ? 's' : 't', id, kind) === 6;
            })
          );
        })) &&
          (await q.locator('[data-rx=r]').count()) === 1 &&
          /sur 16 cartes/.test(await T()),
      );
      await q.click('[data-rx=r]');
      ok('filter removed', (await V()).length === 16);
      await q.click('[data-t=todo]');
      await q.waitForTimeout(200);
      a = await V();
      ok('To find: only missing cards', a.length > 20 && a.every((x) => x.k));
      await q.click('#htr');
      ok(
        'sorts that make sense',
        (await q.locator('#fs [data-tr]').count()) === 3 && (await q.locator('#fs [data-fk]').count()) === 0,
      );
      await snap(q, 'h-trier');
      await q.evaluate(() => __back());
      await q.click('#hft');
      await q.locator('#fs select').selectOption('Dassault');
      await snap(q, 'h-filtrer');
      const n = +(await q.locator('[data-fok]').innerText()).replace(/\D/g, '');
      await q.click('[data-fok]');
      await q.waitForTimeout(150);
      a = await V();
      ok('manufacturer, announced number right ' + n + ' ' + a.length, n === a.length && n > 2);
      await q.click('[data-g=H]');
      ok(
        'changing category removes the filters',
        (await q.locator('[data-rx]').count()) === 0 && (await V()).length > 5,
      );
      await q.click('[data-g=""]');
      await q.click('[data-t=col]');
      await q.click('#hft');
    }
    await q.evaluate(() => N && __back());
    ok('back closes the sheet', (await q.locator('#fs').count()) === 0 && !(await q.locator('#hg').isHidden()));
    await q.click('[data-t=todo]');
    await q.evaluate(() => {
      hg.scrollTop = 3000;
    });
    await q.waitForTimeout(300);
    ok('back to top button', await q.locator('#top').isVisible());
    await snap(q, 'haut');
    await q.click('#top');
    await q.waitForTimeout(1200);
    ok('at the top, button gone', (await q.evaluate(() => hg.scrollTop === 0)) && (await q.locator('#top').isHidden()));
    await q.locator('[data-t=todo]').click();
    await q.locator('[data-g=S]').click();
    await q.waitForTimeout(200);
    ok('space', (await ids()).length > 0 && (await ids()).every((v) => /\|/.test(v)));
    ok('rarity depends on no place', !/Marseille/.test(await T()));
    await q.locator('[data-g=""]').click();
    await q.locator('[data-t=vus]').click();
    await sorting('1', 'per');
    ok('journal of the day', (L = await ids()).includes('a1') && !L.includes('a2'));
    await sorting('rare');
    await snap(q, 'jeu-journal');
    await q.click('#hn');
    await q.waitForTimeout(300);
    let t = await q.evaluate(() => hg.textContent);
    ok(
      'challenges',
      /Avis de recherche[\s\S]*Prime de \d+ points[\s\S]*La famille A320\s*7 sur 7[\s\S]*Tour du hangar/.test(t) &&
        /Missions du jour/.test(t) &&
        /plus belles prises/.test(t) &&
        (await q.locator('.gr .hr').count()) >= 3,
    );
    ok('challenges: nothing overflows', await q.evaluate(() => hg.scrollWidth <= innerWidth));
    await snap(q, 'defis');
    await q.evaluate(() => {
      hg.scrollTop = 1700;
    });
    await q.waitForTimeout(200);
    await snap(q, 'defis-2');
    const pr = await q.evaluate(() => {
      const c = Game.notices().L[0],
        p = Game.points();
      Col.plane({ id: 'zz9', type: c[0] === 't' ? c[1] : '', call: '', reg: '' }, Date.now());
      Game.bilan();
      return [Game.points() - p, Game.notices().L[0][2] > 0, Game.file().length];
    });
    ok('wanted notice filled in ' + pr, pr[1] && pr[0] >= 60 && pr[2] === 1);
    await q.evaluate(() => {
      hg.scrollTop = 0;
    });
    await q.locator('[data-t=col]').click();
    await q.click('#hr0');
    await q.waitForTimeout(300);
    ok('reveal from the Hangar', /1 sur 1/.test(await T()));
    await q.click('#hg #rc');
    await q.waitForFunction(() => !document.getElementById('rn').disabled);
    await q.click('#rn');
    await q.waitForTimeout(500);
    await q.click('#rn');
    await q.waitForTimeout(500);
    await snap(q, 'retour');
    ok('back to the Hangar', (await q.locator('#hr0').count()) === 0 && (await q.locator('#hq').count()) === 1);
    await q.fill('#hq', 'A380');
    await q.waitForTimeout(200);
    await q.locator('[data-v=A388]').first().click();
    await q.waitForTimeout(300);
    ok(
      'detail page: rarity and number',
      /(Commun|Rare|commun)\s*\d+ points\. \d+ appareils recensés/.test(await T()) &&
        /médaille|bronze|argent|or/i.test(await T()) &&
        /Version Zénith/.test(await T()),
    );
    await snap(q, 'fiche-jeu');
    await q.locator('[data-ca]').click();
    await q.waitForTimeout(1500);
    ok('my card', /Airbus A380/.test(await T()) && /km d.autonomie/.test(await T()));
    await snap(q, 'macarte');
    await q.click('#rn');
    await q.waitForTimeout(200);
    await q.click('#hb');
    await q.reload();
    await q.waitForTimeout(900);
    ok('game kept', await q.evaluate(() => Game.notices().L[0][2] > 0));
    /* aircraft of all kinds, most without 3D: always a picture, nothing overlapping, and the airline when it is known */
    {
      const bad1 = [],
        empty = [],
        L = [
          'A388',
          'B763',
          'MIR2',
          'F16',
          'EUFI',
          'A400',
          'C17',
          'NH90',
          'AS32',
          'H47',
          'GLF6',
          'CL60',
          'LJ45',
          'PC24',
          'DR40',
          'DA40',
          'M20P',
          'AN2',
          'DC3',
          'A343',
          'BCS3',
          'CRJ9',
          'SU95',
          'MD11',
          'T6',
          'GLID',
          'B06',
          'R22',
          'A109',
          'E3TF',
        ];
      for (const th of ['livree', 'hublot']) {
        const w = await openPage({ theme: th, alerts: true });
        await w.evaluate((L) => {
          const t = Date.now();
          L.forEach((k, i) => {
            Col.all('t')[k] = { n: 2, f: t, l: t, d: 6.1 };
            Col.all('v')['4b00' + (16 + i).toString(16)] = {
              n: 1,
              f: t,
              l: t,
              t,
              type: k,
              call: i % 3 ? 'SWR' + i : '',
              reg: 'HB-J' + i,
            };
          });
        }, L);
        for (const a of L) {
          await w.evaluate((a) => Hangar.open({ card: ['t', a] }), a);
          await w.waitForTimeout(260);
          let c = await overlaps(w, '.rt');
          /* Fonts and photo may still be settling. */
          if (c.length) {
            await w.waitForTimeout(800);
            c = await overlaps(w, '.rt');
          }
          if (c.length) bad1.push(a + ' ' + c.join(', '));
          if (
            a !== 'GLID' &&
            !(await w
              .waitForSelector('.rt .nw img,.rt .nw canvas', { timeout: 3000, state: 'attached' })
              .catch(() => 0))
          )
            empty.push(a);
          /* an airline is only written on a type it can fly */
          const plausible = await w.evaluate((a) => !!sureAirline(a, 'SWR'), a);
          if (L.indexOf(a) % 3 && plausible && !/Vu chez Swiss/.test(await w.locator('.rt').innerText()))
            empty.push(a + ' without an airline');
        }
        await w.evaluate(() => Hangar.open({ card: ['t', 'MIR2'] }));
        await w.waitForTimeout(400);
        await snap(w, 'cie-carte-' + th);
        await w.close();
      }
      ok('30 aircraft, 2 themes: nothing overlaps ' + bad1.slice(0, 4).join(' ; '), !bad1.length);
      ok('always a picture, and the airline if known ' + empty.slice(0, 6), !empty.length);
    }
    /* each level has its staging, with the real 3D model when it exists */
    for (const [z, k, id] of [
      [1, 't', 'A20N'],
      [2, 't', 'C182'],
      [3, 't', 'EC35'],
      [4, 't', 'RFAL'],
      [5, 't', 'A124'],
      [6, 't', 'A225'],
    ]) {
      const w = await q.evaluate(
        ([k, id]) => {
          const t = Date.now() - 3e9;
          Game.empty(Game.file());
          const D = Col.all(k);
          if (!D[id]) D[id] = { n: 1, f: t, l: t, o: { c: 'TEST12', g: 'F-TEST', h: 9000 }, e: 4 };
          if (id === 'UAE') Col.all('p')['UAE-B77W'] = { n: 1, f: t, l: t };
          if (id === 'KLC') Col.all('p')['KLC-E190'] = { n: 1, f: t, l: t };
          Col.game().q = [{ k, id }];
          return Game.r(k, id);
        },
        [k, id],
      );
      if (w !== z) bad('level ' + id + ' : ' + w);
      await q.evaluate(() => Hangar.open({ rev: 1 }));
      await q.waitForTimeout(300);
      const t0 = Date.now();
      await q.click('#rc');
      if (z > 3) {
        await q.waitForTimeout(800);
        await snap(q, 'attente-' + z);
      }
      await q.waitForFunction(() => !document.getElementById('rn').disabled, null, { timeout: 12000 });
      const ms = Date.now() - t0;
      await q.waitForTimeout(650);
      await snap(q, 'eclat-' + z);
      await q.waitForTimeout(4200);
      ok(
        'level ' + z + ' revealed in ' + ms + ' ms' + ((await q.locator('#rc.d3').count()) ? ', in 3D' : ''),
        await q.evaluate(() => {
          const b = document.querySelector('.rn').getBoundingClientRect(),
            c = document.getElementById('rc').getBoundingClientRect();
          const n = document.getElementById('rn').getBoundingClientRect(),
            w = document.getElementById('rw').getBoundingClientRect();
          return (
            n.bottom <= innerHeight &&
            c.bottom < n.top &&
            /* the first level has no announcement above the card */
            (!w.width || (w.top > 40 && w.left >= 0 && w.right <= innerWidth)) &&
            b.bottom <= c.bottom + 2
          );
        }),
      );
      ok(
        'whole name on the card ' + id,
        await q.evaluate(() => {
          const b = document.querySelector('.rn>b');
          return b.scrollWidth <= b.clientWidth + 1;
        }),
      );
      /* an airliner without an airline shows a photo */
      if (z === 2 || z === 3) ok('3D model on the card ' + id, (await q.locator('#rc.d3 canvas').count()) === 1);
      await snap(q, 'niv-' + z);
      await q.click('#rn');
      await q.waitForTimeout(500);
      await q.click('#rn');
      await q.waitForTimeout(150);
    }
    ok(
      'stars never high enough: said',
      await q.evaluate(() => {
        const s = Object.assign({}, __dbg.s.sats[0]);
        s.rec = Object.assign({}, s.rec, { inclo: (28.5 * Math.PI) / 180 });
        return Game.maxEl(__dbg.s.sats[0], 43.3) === 90 && Game.maxEl(s, 43.3) < 30;
      }),
    );
    await q.close();
  },
};
