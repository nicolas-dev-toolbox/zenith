module.exports = {
  title: 'The Hangar in every theme',
  async run({ openPage, ok, snap }) {
    for (const th of ['affiche', 'format', 'hublot', 'livree']) {
      const q = await openPage({ theme: th, alerts: true });
      await q.click('#hangar');
      await q.waitForTimeout(300);
      ok(
        'hangar ' + th,
        await q.evaluate(
          () =>
            hg.scrollWidth <= innerWidth &&
            [...document.querySelectorAll('#hs button')].every((b) => b.scrollWidth <= b.clientWidth + 1),
        ),
      );
      await snap(q, 'jeu-' + th);
      await q.close();
    }
  },
};
