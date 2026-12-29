module.exports = {
  title: 'Satellite-list-down',
  async run({ openPage, ok }) {
    const q = await openPage({}, () => {
      localStorage.clear();
      localStorage.setItem('ouvert', String(Date.now() - 36e6));
      localStorage.setItem('satVu', '12345');
      __m.panneSat = 1;
    });
    await q.waitForTimeout(1200);
    ok(
      'incomplete orbits: the period stays to be caught up',
      await q.evaluate(() => localStorage.getItem('satVu') === '12345' && !ZENITH.satAll()),
    );
    await q.close();
  },
};
