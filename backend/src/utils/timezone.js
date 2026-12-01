/** Venue-local calendar helpers (no external libs). Shared by analytics and order history filters. */

export function tzParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short',
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type).value;
  return {
    y: Number(get('year')), m: Number(get('month')), d: Number(get('day')), h: Number(get('hour')),
    min: Number(get('minute')), s: Number(get('second')), weekday: get('weekday'),
  };
}

/** Offset of `timeZone` from UTC at `date`, in ms (e.g. +19_800_000 for Asia/Kolkata). */
export function tzOffsetMs(date, timeZone) {
  const p = tzParts(date, timeZone);
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** UTC instant of local midnight for the calendar date y-m-d in `timeZone`. */
export function localMidnightUtc(y, m, d, timeZone) {
  const guess = Date.UTC(y, m - 1, d);
  let t = guess - tzOffsetMs(new Date(guess), timeZone);
  t = guess - tzOffsetMs(new Date(t), timeZone); // second pass handles DST boundaries
  return new Date(t);
}

/** Half-open UTC range [start, end) covering the venue-local dates from..to inclusive ("YYYY-MM-DD"). */
export function localDateRange(from, to, timeZone) {
  const range = {};
  if (from) {
    const [y, m, d] = from.split('-').map(Number);
    range.start = localMidnightUtc(y, m, d, timeZone);
  }
  if (to) {
    const [y, m, d] = to.split('-').map(Number);
    range.end = localMidnightUtc(y, m, d + 1, timeZone); // Date.UTC rolls the day over correctly
  }
  return range;
}
