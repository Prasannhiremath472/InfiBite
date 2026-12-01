import * as memberRepo from '../repositories/member.repository.js';
import * as feedbackRepo from '../repositories/feedback.repository.js';
import * as billRepo from '../repositories/bill.repository.js';
import * as analytics from './analytics.service.js';

/** Neutralise spreadsheet formula injection ( = + - @ tab CR ) and quote when needed. */
export function csvCell(value) {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const toCsv = (header, rows) =>
  [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';

export async function build(venue, report) {
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `${venue.slug}-${report}-${stamp}.csv`;

  if (report === 'members') {
    const members = await memberRepo.listAll(venue.id);
    return {
      filename,
      csv: toCsv(
        ['Name', 'Email', 'Phone', 'Status', 'Stamps', 'Target', 'Rewards redeemed', 'Registered', 'Last visit'],
        members.map((m) => [m.name, m.email, m.phone, m.status, m.currentStamps, m.targetStamps, m.rewardsRedeemed, m.registeredAt, m.lastVisitAt])
      ),
    };
  }

  if (report === 'bills') {
    const bills = await billRepo.listAllForExport(venue.id, {});
    return {
      filename,
      csv: toCsv(
        ['Bill no.', 'Date', 'Table', 'Status', 'Payment', 'Subtotal', 'Discount', 'Taxable value', 'CGST', 'SGST', 'Round off', 'Total'],
        bills.map((b) => [b.billNumber, b.createdAt, b.tableNumber, b.status, b.paymentMethod, b.subtotal, b.discount, b.taxableValue, b.cgst, b.sgst, b.roundOff, b.total])
      ),
    };
  }

  if (report === 'feedback') {
    const items = await feedbackRepo.listAll(venue.id);
    return {
      filename,
      csv: toCsv(
        ['Submitted', 'Status', 'Sentiment', 'Message'],
        items.map((f) => [f.submittedAt, f.status, f.sentiment, f.message])
      ),
    };
  }

  const periods = ['today', 'last7Days', 'last30Days'];
  const summaries = await Promise.all(periods.map((p) => analytics.getSummary(venue, p)));
  return {
    filename,
    csv: toCsv(
      ['Period', 'Scans', 'QR', 'NFC', 'Unique visitors', 'Menu views', 'Loyalty sign-ups', 'Feedback', 'Review clicks'],
      summaries.map((s) => [s.period, s.totalScans, s.qrVsNfc.qr, s.qrVsNfc.nfc, s.uniqueVisitors, s.menuViews, s.loyaltySignups, s.feedbackReceived, s.reviewClicks])
    ),
  };
}
