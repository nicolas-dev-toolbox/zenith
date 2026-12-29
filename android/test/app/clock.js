// Checks run as if it were 1.30 pm: in the evening or at night, passes of the Station and quiet hours would change the results.
const now = new Date(),
  noon = new Date(now);
noon.setHours(13, 30, 0, 0);
const OFFSET = now.getHours() >= 16 || now.getHours() < 9 ? noon - now : 0;

/* Also sent to the page: must not use anything from outside. */
function shiftClock(offset) {
  if (!offset) return;
  const RealDate = Date;
  globalThis.Date = class extends RealDate {
    constructor(...parts) {
      parts.length ? super(...parts) : super(RealDate.now() + offset);
    }
    static now() {
      return RealDate.now() + offset;
    }
  };
}
module.exports = { OFFSET, shiftClock };
