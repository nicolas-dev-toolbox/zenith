/* The Island: cards brought in, flight, circuits, pages of the app opened from it and back, state kept. */
const filled = require('../app/filled-collection');
module.exports = {
  title: 'The Island: my fleet, flying, games, coming back',
  async run({ openPage, ok, snap, catalogue }) {
    const collection = filled();
    for (const type of ['C172', 'R44', 'CL2T']) collection.t[type] = { n: 2, f: Date.now() - 9e8, l: Date.now() - 9e6 };
    const q = await openPage({}, `localStorage.setItem('col', ${JSON.stringify(JSON.stringify(collection))})`);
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

    await inside("$('#ca').click()");
    ok('every card with a 3D model can be chosen', await inside("return $$('[data-in]').length >= 6"));
    await inside("$('[data-in=C172]').click()");
    await inside("$('[data-in=R44]').click()");
    ok('one place per category at first: the others wait', await inside("return !!$('.mr .no')"));
    await inside("$('[data-mt=mine]').click()");
    ok('my fleet: two aircraft, free places left', await inside("return $$('[data-go]').length === 2 && !!$('.fr')"));
    await snap(q, 'island-fleet');

    await inside("$('[data-go=C172]').click()");
    ok('a tap and it is on the runway', await until("$('#throttle') && !$('#throttle').hidden"));
    const lever = JSON.parse(await inside("return JSON.stringify($('#throttle').getBoundingClientRect())"));
    await q.mouse.click(lever.x + 30, lever.y + 8);
    ok('the throttle moves it', await until("!/^0 km/.test($('#gauge span').textContent.trim())"));
    await snap(q, 'island-flight');
    await inside("$('#out').click()");

    await inside("$('#gm').click(); $('[data-p=circuits]').click()");
    ok('five circuits', await inside("return $$('[data-ra]').length === 5"));
    await inside('$(\'[data-ra="0"]\').click()');
    ok('a race starts in the air', await until("/ s /.test($('#gauge span').textContent)"));
    await inside("$('#out').click()");

    await inside("$('#mn').click(); $('[data-p=airline]').click(); $('#hl').click()");
    ok('the hangar opens', await until("$('#hud').classList.contains('hall')"));
    await q.waitForTimeout(1500);
    await snap(q, 'island-hangar');
    await inside("$('#out').click()");

    await inside("$('#gm').click(); $('[data-app=challenges]').click()");
    ok(
      'the challenges open, without the tabs',
      await q.evaluate(() => !hg.hidden && island.hidden && !document.querySelector('#view').offsetHeight),
    );
    await q.evaluate(() => window.__back());
    ok('back: the island again', await q.evaluate(() => hg.hidden && !document.getElementById('island').hidden));
    await q.evaluate(() => {
      for (let i = 0; i < 6 && window.__back(); i++);
    });
    ok('back again: the sky', await q.evaluate(() => document.getElementById('island').hidden));
    ok(
      'the fleet is kept',
      await q.evaluate(() => JSON.parse(localStorage['zenith.island']).fleet.join() === 'C172,R44'),
    );
  },
};
