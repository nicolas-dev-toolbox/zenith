module.exports = {
  title: 'Rows of choices: never two ticked, even for airlines with the same colours',
  async run({ openPage, ok }) {
    const q = await openPage({ theme: 'ciel' });
    /* Every aircraft of the app, met with every airline that flies it here. */
    const faults = await q.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms)),
        out = [],
        seen = { pages: 0, shared: 0 };
      const ticked = (where) =>
        document.querySelectorAll('.chp').forEach((row) => {
          const on = [...row.querySelectorAll('.on')].map((b) => b.textContent);
          if (on.length > 1) out.push(where + ': ' + on.join(' + '));
        });
      for (const type of ['A321', 'A21N', 'A320', 'B738', 'A319']) {
        const flying = Object.keys(FLEET).filter(
          (a) => FLEET[a].includes(type) && CIE[a] && sureAirline(type, a) === a,
        );
        flying.forEach((a, i) => Col.plane({ id: type + a, type, call: a + '1', reg: 'R' + a + i }, Date.now()));
        for (const airline of flying.filter((a) => paintOf(type, a) !== a).concat(flying[0])) {
          if (!airline) continue;
          Hangar.open({ vu: type + flying[0] });
          await wait(60);
          const choice = document.querySelector('.chp [data-c="' + airline + '"]');
          if (!choice) continue;
          choice.click();
          await wait(60);
          seen.pages++;
          if (paintOf(type, airline) !== airline) seen.shared++;
          ticked(type + ' ' + airline);
          const on = document.querySelector('.chp [data-c].on');
          if (!on || on.dataset.c !== airline)
            out.push(type + ' ' + airline + ': the airline chosen is not the one ticked');
        }
      }
      return { out, seen };
    });
    ok(
      `one livery ticked, the one chosen (${faults.seen.pages} pages, ${faults.seen.shared} with shared colours) ` +
        faults.out.slice(0, 4).join(' ; '),
      !faults.out.length && faults.seen.shared > 0,
    );
    await q.close();
  },
};
