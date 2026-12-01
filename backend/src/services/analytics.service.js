import * as eventRepo from '../repositories/event.repository.js';

const DAY_MS = 24 * 60 * 60 * 1000;

// ---------- timezone helpers (venue-local calendar, no external libs) ----------

function tzParts(date, timeZone) {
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
function tzOffsetMs(date, timeZone) {
  const p = tzParts(date, timeZone);
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** UTC instant of local midnight for the calendar date y-m-d in `timeZone`. */
function localMidnightUtc(y, m, d, timeZone) {
  const guess = Date.UTC(y, m - 1, d);
  let t = guess - tzOffsetMs(new Date(guess), timeZone);
  t = guess - tzOffsetMs(new Date(t), timeZone); // second pass handles DST boundaries
  return new Date(t);
}

const dateKey = (p) => `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;

// ---------- summary ----------

const round1 = (n) => Math.round(n * 10) / 10;
const delta = (cur, prev) => (prev === 0 ? (cur > 0 ? 100 : 0) : round1(((cur - prev) / prev) * 100));

/** Current window and the equally long window immediately before it. */
export function resolvePeriod(period, timeZone, now = new Date()) {
  if (period === 'today') {
    const p = tzParts(now, timeZone);
    const from = localMidnightUtc(p.y, p.m, p.d, timeZone);
    const span = now - from;
    const prevFrom = new Date(from.getTime() - DAY_MS);
    return { from, to: now, prevFrom, prevTo: new Date(prevFrom.getTime() + span) };
  }
  const days = period === 'last7Days' ? 7 : 30;
  const from = new Date(now.getTime() - days * DAY_MS);
  return { from, to: now, prevFrom: new Date(from.getTime() - days * DAY_MS), prevTo: from };
}

export async function getSummary(venue, period) {
  const range = resolvePeriod(period, venue.timezone);
  const [cur, prev] = await Promise.all([
    eventRepo.summary(venue.id, range.from, range.to),
    eventRepo.summary(venue.id, range.prevFrom, range.prevTo),
  ]);
  const scans = cur.qr + cur.nfc;
  const prevScans = prev.qr + prev.nfc;
  return {
    period,
    from: range.from.toISOString(),
    to: range.to.toISOString(),
    totalScans: scans,
    scansDelta: delta(scans, prevScans),
    uniqueVisitors: cur.uniqueVisitors,
    visitorsDelta: delta(cur.uniqueVisitors, prev.uniqueVisitors),
    menuViews: cur.menuViews,
    menuViewsDelta: delta(cur.menuViews, prev.menuViews),
    loyaltySignups: cur.loyaltySignups,
    loyaltyDelta: delta(cur.loyaltySignups, prev.loyaltySignups),
    feedbackReceived: cur.feedbackReceived,
    feedbackDelta: delta(cur.feedbackReceived, prev.feedbackReceived),
    reviewClicks: cur.reviewClicks,
    reviewClicksDelta: delta(cur.reviewClicks, prev.reviewClicks),
    qrVsNfc: { qr: cur.qr, nfc: cur.nfc },
  };
}

// ---------- charts ----------

/** Today's scans per local hour. Returns the busy window (min 07:00-19:00) so charts aren't 24 bars of zeros. */
export async function getHourly(venue, now = new Date()) {
  const tz = venue.timezone;
  const p = tzParts(now, tz);
  const from = localMidnightUtc(p.y, p.m, p.d, tz);
  const rows = await eventRepo.scanRows(venue.id, from, now);

  const buckets = Array.from({ length: 24 }, () => ({ scans: 0, visitors: new Set() }));
  for (const r of rows) {
    const h = tzParts(new Date(r.created_at), tz).h;
    buckets[h].scans += 1;
    if (r.visitor_id) buckets[h].visitors.add(r.visitor_id);
  }
  const active = buckets.map((b, h) => (b.scans ? h : null)).filter((h) => h !== null);
  const start = Math.min(7, ...(active.length ? active : [7]));
  const end = Math.max(19, ...(active.length ? active : [19]));
  return buckets.slice(start, end + 1).map((b, i) => ({
    time: `${String(start + i).padStart(2, '0')}:00`,
    scans: b.scans,
    visitors: b.visitors.size,
  }));
}

/** QR vs NFC scans for each of the last 7 local days (oldest first, ending today). */
export async function getDaily(venue, now = new Date()) {
  const tz = venue.timezone;
  const today = tzParts(now, tz);
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const noon = new Date(Date.UTC(today.y, today.m - 1, today.d - i, 12));
    days.push({ y: noon.getUTCFullYear(), m: noon.getUTCMonth() + 1, d: noon.getUTCDate() });
  }
  const from = localMidnightUtc(days[0].y, days[0].m, days[0].d, tz);
  const rows = await eventRepo.scanRows(venue.id, from, now);

  const byDate = new Map(days.map((d) => [dateKey(d), { qr: 0, nfc: 0 }]));
  for (const r of rows) {
    const bucket = byDate.get(dateKey(tzParts(new Date(r.created_at), tz)));
    if (bucket) bucket[r.event_type === 'scan_nfc' ? 'nfc' : 'qr'] += 1;
  }
  return days.map((d) => {
    const key = dateKey(d);
    const b = byDate.get(key);
    const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(
      new Date(Date.UTC(d.y, d.m - 1, d.d, 12))
    );
    return { date: key, day: weekday, qr: b.qr, nfc: b.nfc, total: b.qr + b.nfc };
  });
}

export const getTopItems = (venue, limit = 5) => eventRepo.topItems(venue.id, limit);
