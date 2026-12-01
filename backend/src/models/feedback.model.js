import { bool, iso } from '../utils/mappers.js';

/**
 * Feedback is held back for a delay before staff see it as "Delivered" (so guests cannot be
 * identified by timing). Status is derived from the schedule rather than stored.
 */
export function mapFeedback(row, now = new Date()) {
  const scheduled = new Date(row.scheduled_delivery_at);
  return {
    id: row.id,
    venueId: row.venue_id,
    message: row.message,
    hasPhoto: bool(row.has_photo),
    photoUrl: row.photo_url ?? undefined,
    submittedAt: iso(row.submitted_at),
    scheduledDeliveryTime: iso(row.scheduled_delivery_at),
    status: scheduled <= now ? 'Delivered' : 'Scheduled',
    delayHours: Number(row.delay_hours),
    sentiment: row.sentiment,
  };
}
