module.exports = {
  title: 'Back after a night: everything that passed, aircraft and satellites',
  async run({ openPage, ok, snap, overlaps }) {
    {
      const init = () => {
        __m.air = 'empty';
        localStorage.clear();
        localStorage.setItem('ouvert', String(Date.now() - 10 * 36e5));
        const n = Date.now(),
          e = (h, id, type, call, reg, alt) => ({ id, type, call, reg, alt, t: n - h * 36e5 });
        let L = [
          e(9, 'aa0001', 'A319', 'VOE60EZ', 'EC-NDG', 11160),
          e(8, 'aa0002', 'B738', 'RYR9VX', 'EI-DHA', 900),
          e(5, 'aa0003', 'A20N', 'EZY12AB', 'G-UZHA', 10500),
          e(3, 'aa0001', 'A319', 'VOE61EZ', 'EC-NDG', 8000),
          e(12, 'aa0009', 'A388', 'UAE73', 'A6-EVB', 12000),
          e(1, 'aa0004', 'EC35', 'SAMU13', 'F-HSAM', 400),
        ];
        N.takeCaught = () => {
          const r = JSON.stringify(L);
          L = [];
          return r;
        };
        N.takeGap = () => 40;
        /* The false orbit below only exists on the main thread: the Worker answers with that one pass. */
        const passedAt = n - 4 * 36e5;
        window.Worker = class {
          postMessage(asked) {
            const inTime = asked.a < passedAt && passedAt < asked.b;
            setTimeout(
              () => this.onmessage({ data: { n: asked.n, R: inTime ? [['sat:25544', { t: passedAt, d: 3.3 }]] : [] } }),
              20,
            );
          }
        };
        const o = setInterval(() => {
          if (!window.Sky) return;
          clearInterval(o);
          const T = Date.now() - 4 * 36e5;
          Sky.sat = (s, ob, t) => {
            const d = Math.abs(t - T) / 6e4;
            return {
              az: 180,
              el: /25544/.test(s.id) ? 82 - d * 9 : -20,
              range: 500,
              lat: /25544/.test(s.id) && d < 20 ? 43.33 + ((t - T) / 6e4) * 3.8 : -50,
              lon: 5.4,
              h: 418,
              v: 27600,
              lit: false,
            };
          };
        }, 5);
      };
      let q = await openPage({ withCards: 1 }, init);
      await q.waitForFunction(() => Col.has('s', 'sat:25544'), null, { timeout: 20000 }).catch(() => {});
      await q.waitForTimeout(1000);
      const T = () => q.locator('#hg').innerText();
      let t = await T();
      ok('the pack first', /Déchire le haut/.test(t));
      await snap(q, 'paquet');
      await q.click('#pq', { force: true });
      await q.waitForTimeout(1200);
      t = await T();
      ok('then the cards', /1 sur \d+/.test(t) && (await q.locator('#rc').count()) === 1);
      await snap(q, 'carte-dos');
      {
        /* an aircraft flying by meanwhile adds its card at the end */
        for (let i = 0; await q.locator('#rc').count(); i++) {
          if (i)
            ok(
              'card ' + (i + 1) + ' already turned',
              await q.evaluate(
                () =>
                  !document.getElementById('rn').disabled &&
                  document.getElementById('hg').classList.contains('opening'),
              ),
            );
          else await q.click('#rc');
          await q.waitForFunction(() => !document.getElementById('rn').disabled, null, { timeout: 9000 });
          {
            await q.waitForTimeout(500);
            const c = await overlaps(q, '.rt');
            ok('card ' + (i + 1) + ': nothing overlaps ' + c, !c.length);
          }
          const last = /Terminer/.test(await q.locator('#rn').innerText());
          await q.waitForTimeout(i === 0 || last ? 3200 : 300);
          if (i === 0 || last) await snap(q, 'carte-' + (i ? 'rare' : 'commun'));
          await q.click('#rn');
          await q.waitForTimeout(400);
        }
      }
      await q.waitForTimeout(300);
      ok('watch cut off: said frankly', /coupée 40\smin/.test(await T()));
      ok(
        'summary of the discoveries ' +
          (await q.locator('#hh').innerText()) +
          JSON.stringify(await q.evaluate(() => Game.file())),
        /^[\d\s]+ points/.test(await q.locator('#hh').innerText()) &&
          (await q.evaluate(() => !Game.file().some((x) => x.id === 'VOE' || x.id === 'A319'))),
      );
      await snap(q, 'bilan');
      await q.click('#rn');
      await q.waitForTimeout(300);
      ok('then the sky, without the list of known passes', await q.locator('#hg').isHidden());
      await q.waitForTimeout(1500);
      ok('only once', await q.locator('#hg').isHidden());
      ok(
        'everything is counted anyway',
        await q.evaluate(
          () =>
            Col.has('t', 'A388') &&
            Col.get('t', 'A319').n === 2 &&
            Col.has('s', 'sat:25544') &&
            ZENITH.abs().l.length === 6,
        ),
      );
      await q.click('#hangar');
      await q.locator('[data-t=vus]').click();
      ok('the rest is in the Journal', /Volotea/.test(await T()));
      await q.click('#habs');
      await q.waitForTimeout(1200);
      t = await T();
      ok(
        'my new ones only',
        /5 nouveautés pendant ton absence/.test(t) &&
          (await q.locator('.hr').count()) === 5 &&
          /Airbus A319\s*Volotea, .*\d\d:\d\d, 11\s160 m d.altitude/.test(t) &&
          /Station spatiale internationale[\s\S]*418 km d.altitude, [\d\s]+m à côté de toi/.test(t) &&
          (await q.evaluate(() => +localStorage.getItem('satVu') > Date.now() - 6e5)),
      );
      await snap(q, 'absence');
      await q.click('#sky');
      await q.evaluate(() => {
        __resume(false);
        __resume(true);
      });
      await q.waitForTimeout(500);
      ok('quick round trip: nothing', await q.locator('#hg').isHidden());
      await q.evaluate(() => {
        const n = Date.now();
        __resume(false);
        __here(n - 36e5);
        N.takeCaught = () =>
          JSON.stringify([{ id: 'bb1111', type: 'A333', call: 'SWR1', reg: 'HB', alt: 9000, t: n - 6e5 }]);
        N.takeTarget = () => 'vu:bb1111';
        __resume(true);
        __target();
      });
      await q.waitForTimeout(600);
      ok('notification: its detail page', /Airbus A330-300[\s\S]*Swiss/.test(await T()));
      await q.close();
      q = await openPage({}, () => {
        localStorage.setItem('ouvert', String(Date.now() - 36e5));
        N.takeCaught = () =>
          JSON.stringify([
            { id: 'aa0001', type: 'A319', call: 'VOE62EZ', reg: 'EC-NDG', alt: 8000, t: Date.now() - 6e5 },
          ]);
      });
      ok(
        'nothing new: straight to the sky',
        (await q.locator('#hg').isHidden()) && (await q.evaluate(() => Col.get('t', 'A319').n >= 2)),
      );
      await q.close();
    }
  },
};
