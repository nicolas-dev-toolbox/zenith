module.exports = {
  title: 'Squadron, guessing, fleets, logbook, aircraft held in the viewfinder',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
      const get = N.get,
        square = [
          {
            i: 'FR-13',
            c: 'FR',
            n: { en: 'Bouches-du-Rhône' },
            p: [[5000, 43000, 6000, 43000, 6000, 44000, 5000, 44000]],
          },
          { i: 'FR-83', c: 'FR', n: { en: 'Var' }, p: [[6000, 43000, 7000, 43000, 7000, 44000, 6000, 44000]] },
        ];
      N.get = (i, u) =>
        /sky\/regions\/40_5\.json$/.test(u)
          ? setTimeout(() => __cb(i, 200, JSON.stringify(square)), 10)
          : get.call(N, i, u);
    });
    await q.waitForFunction(() => window.__dbg && __dbg.s.me);
    const DAY = 864e5;
    /* Ten models known for a month; the A320 flies every hour, the helicopter once. */
    const r = await q.evaluate(async (DAY) => {
      const now = Date.now(),
        types = ['A320', 'A319', 'B738', 'EC35', 'A21N', 'E190', 'C172', 'AT75', 'B77W', 'A332'];
      types.forEach((type, k) => {
        Col.plane({ id: 'old' + k, type, call: 'AFR' + k + '1', reg: 'F-OL' + k }, now - 30 * DAY);
      });
      for (let i = 0; i < 100; i++)
        Col.plane({ id: 'afr' + i, type: 'A320', call: 'AFR12' + i, reg: 'F-A' + i }, now - 20 * DAY + i * 36e5);
      Game.bilan();
      const out = { gains: ['A320', 'EC35'].map(Play.progress) };
      ['A320', 'EC35', 'A319', 'B738', 'C172'].forEach((t, i) => Play.enlist(i, t));
      out.twice = Play.enlist(2, 'A320');
      const before = Game.med('t', 'EC35').n,
        points = Game.points();
      await new Promise((done) => setTimeout(done, 20));
      Col.plane({ id: 'new1', type: 'EC35', call: 'SAMU13', reg: 'F-SAMU' }, Date.now());
      out.said = Game.bilan();
      out.medal = Game.med('t', 'EC35').n - before;
      out.seen = Col.get('t', 'EC35').n;
      out.points = Game.points() - points;
      out.locked = Play.enlist(1, 'AT75');
      out.changed = Play.enlist(2, 'AT75');
      return out;
    }, DAY);
    ok('the rarer here, the more it gains ' + r.gains, r.gains[0] >= 1 && r.gains[1] > r.gains[0]);
    ok(
      'a card of the squadron flies: ' + JSON.stringify(r),
      r.medal === 1 + r.gains[1] && r.seen === 2 && r.points >= 40,
    );
    ok('a card that flew stays, the others can change', !r.twice && !r.locked && r.changed);
    /* The next day: same cards, nothing flown yet, what was earned stays. */
    const next = await q.evaluate((DAY) => {
      const real = Date.now;
      const kept = Game.med('t', 'EC35').n;
      Date.now = () => real() + DAY;
      Game.bilan();
      const s = Play.squadron(),
        o = [s.L.join(), Object.keys(s.f).length, Game.med('t', 'EC35').n === kept];
      Date.now = real;
      return o;
    }, DAY);
    ok('the next day ' + next, next[0] === 'A320,EC35,AT75,B738,C172' && next[1] === 0 && next[2]);
    await q.evaluate(() => Hangar.open({ tab: 'defi' }));
    await q.waitForTimeout(400);
    await snap(q, 'play-goals');
    /* Remove an unflown card, then find the place to add one. */
    const removed = await q.evaluate(() => {
      const before = Play.squadron().L.filter(Boolean).length;
      document.querySelector('[data-unsquad]').click();
      const s = Play.squadron().L;
      return [
        before - s.filter(Boolean).length,
        !!document.querySelector('.sqa'),
        document.querySelector('.sqa small').textContent,
      ];
    });
    ok('a card leaves the squadron, a place is free ' + removed, removed[0] === 1 && removed[1]);
    await q.click('.sqa');
    await q.waitForTimeout(300);
    await q.click('#sql [data-ca]');
    await q.waitForTimeout(300);
    ok('and another one comes in', await q.evaluate(() => Play.squadron().L.filter(Boolean).length === 5));
    /* Guess: every question has its answer once, four different models. */
    const g = await q.evaluate(() => Play.guesses().L);
    ok(
      'five questions of four choices ' + JSON.stringify(g),
      g.length === 5 && g.every(([t, c]) => c.length === 4 && new Set(c).size === 4 && c.includes(t)),
    );
    await q.click('[data-page="guess"]');
    await q.waitForTimeout(500);
    await snap(q, 'play-guess');
    for (let i = 0; i < 5; i++) {
      const name = g[i][0],
        wrong = g[i][1].find((t) => t !== name);
      await q.click(`[data-guess="${i === 1 ? wrong : name}"]`);
      if (i === 1) await snap(q, 'play-guess-wrong');
      await q.click('#gnx');
    }
    await snap(q, 'play-guess-end');
    ok(
      'four out of five',
      await q.evaluate(() => Play.count('gn') === 4 && /4/.test(document.querySelector('.gend').innerText)),
    );
    await q.evaluate(() => Hangar.back());
    ok(
      'played once a day',
      await q.evaluate(() => {
        document.querySelector('[data-page="guess"]').click();
        const none = !document.querySelector('[data-guess]') && !!document.querySelector('.gend');
        Hangar.back();
        return none;
      }),
    );
    /* Fleets: single aircraft, not passes. */
    await q.click('[data-span=long]');
    await q.click('[data-page="fleets"]');
    await q.waitForTimeout(300);
    await snap(q, 'play-fleets');
    const names = () => q.evaluate(() => [...document.querySelectorAll('#fll b')].map((b) => b.textContent));
    await q.evaluate(() => {
      Col.plane({ id: 'zz1', type: 'B738', call: 'RYR1', reg: 'EI-ZZ' }, Date.now());
      Col.plane({ id: 'zz2', type: 'A21N', call: 'WZZ1', reg: 'HA-ZZ' }, Date.now());
      Hangar.back();
      document.querySelector('[data-page="fleets"]').click();
    });
    const az = await names();
    ok('fleets from A to Z ' + az, az.length === 3 && az.join() === [...az].sort((a, b) => a.localeCompare(b)).join());
    await q.click('[data-sort="big"]');
    ok('largest first', (await names())[0] === 'Air France');
    await q.fill('#sqq', 'wizz');
    ok('found by name', /^Wizz/.test((await names()).join()));
    await q.fill('#sqq', '');
    const f = await q.evaluate(() => {
      const list = Play.fleets()[0];
      Col.plane({ id: 'afr5', type: 'A320', call: 'AFR125', reg: 'F-A5' }, Date.now());
      return [list.a, list.n, Play.fleets()[0].n];
    });
    ok('fleet of Air France ' + f, f[0] === 'AFR' && f[1] >= 100 && f[2] === f[1]);
    await q.click('#fll button');
    await q.waitForTimeout(300);
    await snap(q, 'play-airline');
    ok('registrations listed', await q.evaluate(() => document.querySelectorAll('.regs button').length > 60));
    await q.evaluate(() => Hangar.close());
    /* Logbook: an aircraft passes while the app is open. */
    const pass = (hex) => ({
      hex,
      lat: 43.3,
      lon: 5.42,
      alt_geom: 9000,
      gs: 400,
      track: 90,
      seen_pos: 0,
      flight: 'AFR77',
      t: 'A320',
      r: 'F-ZZ',
    });
    await q.evaluate((p) => {
      __dbg.ingest([p]);
      __dbg.collect();
    }, pass('cc0001'));
    await q.waitForTimeout(300);
    const places = await q.evaluate((p) => {
      __dbg.collect();
      __dbg.s.me.lon = 6.4;
      __dbg.ingest([Object.assign(p, { lon: 6.42 })]);
      __dbg.collect();
      __dbg.collect();
      return Play.places().map((x) => [x.i, x.m, x.n]);
    }, pass('cc0002'));
    ok(
      'one stamp per region ' + JSON.stringify(places),
      places
        .map((p) => p[0])
        .sort()
        .join() === 'FR-13,FR-83',
    );
    await q.evaluate(() => {
      __dbg.s.me.lon = 5.4;
      Hangar.open({ tab: 'defi' });
    });
    await q.click('[data-span=long]');
    await q.click('[data-page="places"]');
    await q.waitForTimeout(200);
    await snap(q, 'play-places');
    const wide = await q.evaluate(() => hg.scrollWidth <= innerWidth);
    ok('nothing sticks out', wide);
    await q.evaluate(() => Hangar.close());
    await q.close();

    /* Viewfinder: held for a moment, confirmed without a button. */
    const v = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    await v.waitForFunction(() => window.__dbg && __dbg.s.me);
    await v.evaluate(() => {
      const me = __dbg.s.me;
      __dbg.ingest([
        {
          hex: 'dd0001',
          lat: me.lat + 0.04,
          lon: me.lon + 0.05,
          alt_geom: 9000,
          gs: 0,
          track: 90,
          seen_pos: 0,
          flight: 'AFR78',
          t: 'A320',
          r: 'F-VV',
        },
      ]);
      __dbg.collect();
      if (!hg.hidden) Hangar.close();
    });
    const point = (away) =>
      v.evaluate((away) => {
        const p = __dbg.planes.dd0001,
          l = Sky.look(__dbg.s.me, p.lat, p.lon, p.alt);
        __m.az = l.az + away;
        __m.el = l.el;
      }, away);
    await point(40);
    await v.evaluate(() => document.getElementById('vis').click());
    await v.waitForTimeout(2600);
    const before = await v.evaluate(() => Play.count('wn'));
    await point(0);
    await v.waitForTimeout(900);
    await snap(v, 'play-hold');
    await v.waitForFunction(() => Play.count('wn') === 1, null, { timeout: 12000 }).catch(() => {});
    await snap(v, 'play-held');
    const eye = await v.evaluate(() => [Play.count('wn'), Col.get('t', 'A320').e & 128]);
    ok(
      'beside it: nothing; held: confirmed once ' + before + ' ' + eye,
      before === 0 && eye[0] === 1 && eye[1] === 128,
    );
    await v.waitForTimeout(2500);
    ok('not twice the same day', (await v.evaluate(() => Play.count('wn'))) === 1);
    await v.close();
  },
};
