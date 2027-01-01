/* The Island: cards brought in, flight, circuits, pages of the app opened from it and back, state kept. */
const filled = require('../app/filled-collection');
module.exports = {
  title: 'The Island: my fleet, flying, games, coming back',
  async run({ openPage, ok, snap, catalogue }) {
    const collection = filled();
    for (const type of ['C172', 'R44', 'CL2T']) collection.t[type] = { n: 2, f: Date.now() - 9e8, l: Date.now() - 9e6 };
    const q = await openPage(
      { withGuides: true },
      `localStorage.setItem('guides', '{"sky":1,"cards":1,"challenges":1}'); localStorage.setItem('col', ${JSON.stringify(JSON.stringify(collection))})`,
    );
    const inside = (code) =>
        q.evaluate(
          (code) =>
            new Function('$', '$$', code)(
              (s) => document.getElementById('island').shadowRoot.querySelector(s),
              (s) => [...document.getElementById('island').shadowRoot.querySelectorAll(s)],
            ),
          code,
        ),
      until = (code) =>
        q
          .waitForFunction(
            (code) =>
              new Function('$', 'return ' + code)((s) =>
                document.getElementById('island')?.shadowRoot.querySelector(s),
              ),
            code,
            { timeout: 60000 },
          )
          .then(() => true)
          .catch(() => false);
    await q.evaluate((c) => Live.apply(c), catalogue());
    await q.click('#play');
    ok('the island opens', await until("$('#boot') && $('#boot').hidden && $('#lvl').textContent"));

    ok('Mado greets the player', await until("!$('#talk').hidden && $('#talk p').textContent.length > 10"));
    await inside("$('#talk').click()");
    ok(
      'a step left before its end is not marked as explained',
      await q.evaluate(() => JSON.parse(localStorage.getItem('zenith.island') || '{}').told !== 0),
    );
    for (let i = 0; i < 3; i++) await inside("$('#talk').click()");
    ok('then opens the airline', await until("!$('#sheet').hidden && !!$('#cok')"));
    await snap(q, 'island-airline');
    await inside(
      `$('#cn').value = 'Mistral'; $('#cn').dispatchEvent(new Event('input', { bubbles: true })); $('#cok').click()`,
    );
    ok(
      'and explains the next step: the parcel',
      await until("!$('#talk').hidden && $('#talk p').textContent.length > 10"),
    );
    await inside("$('#alone').click()");
    ok('the player may go on alone', await inside("return $('#talk').hidden && $('#bar').offsetHeight > 0"));
    await inside("$('#md').click(); $('[data-ask=now]').click()");
    ok('Mado explains again when asked', await until("!$('#talk').hidden && $('#talk p').textContent.length > 10"));
    await inside("$('#alone').click()");
    await inside("$('#ca').click(); $('[data-p=build]').click()");
    await inside("$('#mv').click()");
    ok(
      'Build leads to moving the objects, seen from above',
      await inside("return $('#hud').classList.contains('above') && $('#sheet').hidden"),
    );
    ok('with a button to leave', await inside("return $('#out').offsetHeight > 0"));
    await inside("$('#out').click()");
    ok('and back on foot', await inside("return !$('#hud').classList.contains('above') && $('#bar').offsetHeight > 0"));
    await inside("$('#ca').click()");
    ok('six buildings, each with one door', await inside("return $$('.mt [data-p]').length === 6"));
    ok('and a map with a mark for each', await inside("return $$('.im .house').length === 6 && !!$('.im .me')"));
    await snap(q, 'island-places');
    for (const page of ['office', 'tower', 'museum', 'cafe', 'build']) {
      await inside(`$('[data-p=${page}]').click()`);
      ok('page: ' + page, await inside("return !$('#sheet').hidden && $('#sheet').textContent.length > 80"));
      await snap(q, 'island-' + page);
      await inside("$('.x.up').click()");
    }
    await inside("$('.x').click(); $('#lvl').click()");
    ok('the page of the island opens from its name', await inside("return $$('[data-up]').length === 7"));
    await snap(q, 'island-island');
    await inside("$('.x').click(); $('#ca').click(); $('[data-p=cards]').click()");
    ok('every card with a 3D model can be chosen', await inside("return $$('[data-in]').length >= 6"));
    await inside("$('[data-in=C172]').click()");
    await inside("$('[data-in=R44]').click()");
    ok('one place per category at first: the others wait', await inside("return !!$('.mr .no')"));
    await inside("$('[data-mf=heli]').click()");
    ok(
      'only helicopters when asked',
      await inside("return $$('.mr').length > 0 && $$('.mr').length === +$('[data-mf=heli] small').textContent"),
    );
    ok(
      'every card shown has its picture',
      await inside(
        "$('[data-mf=\"\"]').click(); return $$('.mr img').length === $$('.mr').length && $$('.mr img').every((i) => i.getAttribute('src'))",
      ),
    );
    await inside("$('[data-mt=mine]').click()");
    ok('my fleet: two aircraft, free places left', await inside("return $$('[data-go]').length === 2 && !!$('.fr')"));
    await snap(q, 'island-fleet');

    await inside("$('[data-go=C172]').click()");
    ok('a tap and it is on the runway', await until("$('#throttle') && !$('#throttle').hidden"));
    const lever = JSON.parse(await inside("return JSON.stringify($('#throttle').getBoundingClientRect())"));
    await q.mouse.click(lever.x + 30, lever.y + 8);
    ok(
      'each name is used once in the page',
      await inside("const L = $$('[id]').map((e) => e.id); return new Set(L).size === L.length"),
    );
    ok('a line says what to do', await until("!$('#hint').hidden && $('#hint').textContent.length > 5"));
    ok('the throttle moves it', await until("!/^0 km/.test($('#gauge span').textContent.trim())"));
    await snap(q, 'island-flight');
    await inside("$('#out').click()");
    /* A helicopter: the real lever, under a real finger. */
    await inside(
      "$('#ca').click(); $('[data-p=cards]').click(); $('[data-mt=mine]')?.click(); $('[data-go=R44]').click()",
    );
    ok('a helicopter has a lever too', await until("$('#throttle.lift') && !$('#throttle').hidden"));
    const metres = async () => +(await inside("return $('#gauge span').textContent.match(/(\\d+) m$/)?.[1]"));
    await q.mouse.move(lever.x + 30, lever.y + 8);
    await q.mouse.down();
    ok('pushed up, it climbs', await until("+$('#gauge span').textContent.match(/(\\d+) m$/)[1] > 60"));
    await q.mouse.up();
    await q.waitForTimeout(2500);
    const held = await metres();
    await q.waitForTimeout(2000);
    ok('let go, it keeps its height', Math.abs((await metres()) - held) < 8, held + ' then ' + (await metres()));
    await inside("$('#out').click()");

    await inside("$('#ca').click(); $('[data-p=tower]').click(); $('[data-p=circuits]').click()");
    ok('five circuits', await inside("return $$('[data-ra]').length === 5"));
    await inside('$(\'[data-ra="0"]\').click()');
    ok('a race starts in the air', await until("/ s /.test($('#gauge span').textContent)"));
    await inside("$('#out').click()");

    await inside("$('#ca').click(); $('[data-p=cards]').click(); $('[data-mt=mine]').click(); $('#hl').click()");
    ok('the hangar opens', await until("$('#hud').classList.contains('hall')"));
    await q.waitForTimeout(1500);
    await snap(q, 'island-hangar');
    await inside("$('#out').click()");

    ok(
      'no button under the status bar',
      await q.evaluate(() => {
        const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top'));
        const all = [...document.getElementById('island').shadowRoot.querySelectorAll('#hud button')];
        return top > 0 && all.every((b) => !b.offsetHeight || b.getBoundingClientRect().top >= top);
      }),
    );
    await inside(
      "$('#ca').click(); $('[data-p=cards]').click(); $('[data-mt=mine]').click(); $('[data-li=C172]').click()",
    );
    ok(
      'the whole world is on the map',
      await until("$('.wd path') && $('#sheet').querySelectorAll('g[data-ci]').length > 35"),
    );
    await inside("$('g[data-ci]:not(.no)').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
    await inside("$('#gol').click()");
    ok(
      'sent to a city: back to the hangar, where it no longer is',
      await until("$('[data-mt=mine]') && !$('[data-li=C172]') && !!$('[data-det=R44]')"),
    );
    await inside("$('.fr[data-p=flights]').click()");
    ok('its flight on a map', await until("/km/.test($('[data-km]')?.textContent) && $('[data-av]')"));
    await snap(q, 'island-flights');
    const at = () => inside("return $('[data-av]').getAttribute('transform')");
    const first = await at();
    await q.evaluate(() => ((window.__now = Date.now), (Date.now = () => window.__now() + 36e5)));
    await q.waitForTimeout(1500);
    ok('it moves with the time', (await at()) !== first);
    await q.evaluate(() => (Date.now = window.__now));
    await inside("$('.x:not(.up)').click(); $('#ca').click(); $('[data-p=cards]').click()");
    ok('the hangar tells who is flying', await inside("return !$('#sheet').hidden && !!$('.fr[data-p=flights]')"));
    await inside("$('.x:not(.up)').click()");
    await inside("$('#ca').click(); $('[data-p=museum]').click()");
    await q.waitForTimeout(400);
    const fitted = await inside("return $$('.pg .on').length");
    await inside("$('[data-fit]') && $('[data-fit]').click()");
    ok(
      'a part can be fitted whenever its button is lit',
      await inside(`return !$('[data-fit]:not([disabled])') || $$('.pg .on').length > ${fitted}`),
    );
    await inside("$('.x').click()");

    await inside("$('#ca').click(); $('[data-p=tower]').click(); $('[data-p=circuits]').click()");
    await inside("$('.x.up').click()");
    ok('the arrow goes back one level', await inside("return !!$('[data-p=surface]') && !!$('.x.up')"));
    await q.evaluate(() => window.__back());
    ok('the back key too', await inside("return !!$('[data-p=museum]') && !$('.x.up')"));
    await q.evaluate(() => (window.__back(), window.__back()));
    ok('it asks before leaving', await inside("return !!$('#bye') && !!$('#stay')"));
    await inside("$('#stay').click()");
    await inside("$('#ca').click(); $('[data-p=cafe]').click(); $('[data-app=challenges]').click()");
    ok(
      'the challenges open, without the tabs',
      await q.evaluate(() => !hg.hidden && island.hidden && !document.querySelector('#view').offsetHeight),
    );
    await q.evaluate(() => window.__back());
    ok('back: the island again', await q.evaluate(() => hg.hidden && !document.getElementById('island').hidden));
    /* The island goes out to friends as it is; the same one comes back under another name. */
    await q.evaluate(() => {
      const leo = { p: 'f'.repeat(64), n: 'Léo' };
      Friends.all = () => [leo];
      Friends.publishIsland = async (o) => (window.__shared = JSON.stringify(o));
      Friends.islandOf = async () => ({ ...JSON.parse(window.__shared), name: 'Skerry', cn: 'Leo Air' });
      Friends.canOffer = () => true;
      Friends.offer = (p, kind, n) => (window.__offered = [kind, n]);
      while (!document.getElementById('island').hidden) window.__back();
      document.getElementById('play').click();
    });
    await q.waitForFunction(() => window.__shared).catch(() => {});
    const size = await q.evaluate(() => (window.__shared || '').length);
    ok('the island I share is light: ' + size, size > 500 && size < 40000);
    /* Arranging: lined up, one more beside, undo, and the way out of the land tools. */
    await inside("$('#ca').click(); $('[data-p=build]').click(); $('[data-put=fence], [data-put]').click()");
    const all = () => q.evaluate(() => JSON.parse(localStorage['zenith.island']).things.length);
    const saved = () => q.waitForTimeout(4600);
    await saved();
    const count = await all();
    const island = () => q.evaluate(() => JSON.parse(localStorage['zenith.island']));
    const levels = async () =>
      (await island()).things
        .filter((t) => t.k === 'house')
        .map((t) => t.l)
        .join();
    const before = await levels();
    ok('aircraft sleep in the hangar', (await island()).things.find((t) => t.e === 'R44')?.in === 1);
    ok('an object in hand can be undone', await inside("return $('#undo').offsetHeight > 0 && !$('#undo').disabled"));
    await inside("$('#undo').click()");
    await saved();
    ok('undo takes it back', (await all()) === count - 1);
    ok('undo leaves the houses at their level', /2/.test(before) && (await levels()) === before);
    ok(
      'nothing stands in something else',
      await q.evaluate(() => {
        const wide = {
            house: 5.4,
            hangar: 14,
            tower: 5.5,
            workshop: 7,
            museum: 8.5,
            office: 8,
            cafe: 7.5,
            lighthouse: 5,
          },
          L = JSON.parse(localStorage['zenith.island']).things.filter((t) => wide[t.k]);
        return L.every((a) =>
          L.every((b) => a === b || Math.hypot(a.x - b.x, a.z - b.z) > (wide[a.k] + wide[b.k]) * 0.6),
        );
      }),
    );
    await inside("$('#out').click()");
    await inside("$('#ca').click(); $('[data-p=build]').click(); $('[data-v=terrain]').click()");
    ok('a way out of the land tools', await inside("return $('#out').offsetHeight > 0"));
    await inside("$('#out').click()");
    const things = () => inside("return $$('#obj:not([hidden]) [data-o]').length");
    await inside("$('#ca').click(); $('[data-p=build]').click(); $('[data-put]').click()");
    ok('an object is placed', await until("!$('#obj').hidden && !!$('#obj [data-o=in]')"));
    await inside("$('#obj [data-o=in]').click()");
    ok('and put away, in every language', (await things()) === 0);
    await inside("$('.x')?.click()");
    await inside("$('#ca').click(); $('[data-p=build]').click()");
    ok('every picture of an object is drawn', await inside("return $$('#sheet img').every((i) => i.src.length > 100)"));
    await inside("$('.x').click()");
    await inside("$('#lvl').click()");
    ok(
      'the page of new land shows where it goes',
      await inside(
        "const b = $('[data-up=land]'); if (b.disabled) return true; b.click(); return $$('.im .spot').length > 5 && !!$('#exg')",
      ),
    );
    await inside("$('.x').click()");
    await inside("$('#ca').click(); $('[data-p=museum]').click(); $('#mw').click()");
    ok('the museum has its room', await until("$('#hud').classList.contains('hall')"));
    await q.waitForTimeout(1500);
    await snap(q, 'island-museum-room');
    await inside("$('#out').click()");
    /* The app stayed open all night. */
    const gift = await q.evaluate(async () => {
      const real = Date.now;
      const wait = (t) => new Promise((r) => setTimeout(r, t));
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
      Date.now = () => real() + 864e5;
      Object.defineProperty(document, 'hidden', { value: false, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
      await wait(5000);
      const day = JSON.parse(localStorage['zenith.island']).date,
        d = new Date(Date.now());
      Date.now = real;
      return day === d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
    });
    ok('a new day begins without closing the app', gift);
    await inside("$('#gift').hidden = true");
    const mine = await inside("return $('#lvl').textContent");
    await inside("$('#ca').click(); $('[data-p=cafe]').click(); $('[data-p=visits]').click()");
    await inside("$('[data-vi]').click()");
    ok('on the island of a friend', await until("/Skerry/.test($('#lvl').textContent)"));
    ok('nothing to change there', await inside("return !$('#bar').offsetHeight && $('#guest').offsetHeight > 0"));
    await q.waitForTimeout(3000);
    await snap(q, 'island-visit');
    await inside("$('#go').click(); $('[data-pr=metal]').click()");
    ok('a present leaves my chest', await q.evaluate(() => String(window.__offered) === 'metal,3'));
    await inside("$('#gh').click()");
    ok('home again, as it was', (await inside("return $('#lvl').textContent")) === mine);
    await q.evaluate(() => {
      for (let i = 0; i < 6 && window.__back(); i++);
    });
    ok('back again: the sky', await q.evaluate(() => document.getElementById('island').hidden));
    await q.evaluate(() => Isle.visit('f'.repeat(64)));
    ok('from the page of a friend: their island', await until("/Skerry/.test($('#lvl').textContent)"));
    await inside("$('#gh').click()");
    ok('and back to that page', await q.evaluate(() => document.getElementById('island').hidden && !po.hidden));
    await q.evaluate(() => Friends.close());
    ok(
      'the fleet is kept',
      await q.evaluate(() => JSON.parse(localStorage['zenith.island']).fleet.join() === 'C172,R44'),
    );
  },
};
