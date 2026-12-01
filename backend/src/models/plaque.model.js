import { bool, iso } from '../utils/mappers.js';
import { env } from '../config/env.js';

/** Build the URL encoded in the plaque's QR code / NFC tag. Always generated server-side. */
export function buildPlaqueUrl(venueSlug, plaque) {
  const params = new URLSearchParams({ plaque: plaque.code });
  if (plaque.tableNumber) params.set('table', plaque.tableNumber);
  return `${env.publicAppUrl}/v/${venueSlug}?${params.toString()}`;
}

export function mapPlaque(row, venueSlug) {
  const plaque = {
    id: row.id,
    venueId: row.venue_id,
    code: row.code,
    label: row.label,
    type: row.type,
    style: row.style,
    isActive: bool(row.is_active),
    totalScans: row.total_scans,
    nfcTaps: row.nfc_taps,
    qrScans: row.qr_scans,
    lastScannedAt: iso(row.last_scanned_at) ?? '',
    tableNumber: row.table_number ?? undefined,
  };
  return { ...plaque, qrPayloadUrl: buildPlaqueUrl(venueSlug, plaque) };
}
