import { randomInt } from 'node:crypto';
import { ApiError } from '../utils/ApiError.js';
import { newId } from '../utils/security.js';
import { pageMeta, paginate } from '../utils/pagination.js';
import * as feedbackRepo from '../repositories/feedback.repository.js';
import * as audit from './audit.service.js';

/** Guests' feedback is released to staff after a random 2-5 hour delay. */
export async function submit(venue, { message, photoUrl }) {
  const delayHours = randomInt(4, 11) / 2; // 2.0 .. 5.0 in half-hour steps
  const now = new Date();
  const id = newId();
  await feedbackRepo.insert({
    id,
    venueId: venue.id,
    message,
    hasPhoto: Boolean(photoUrl),
    photoUrl,
    sentiment: 'neutral',
    delayHours,
    submittedAt: now,
    scheduledDeliveryAt: new Date(now.getTime() + delayHours * 3_600_000),
  });
  return { id, delayHours };
}

export async function list(venue, query) {
  const { items, total } = await feedbackRepo.list(venue.id, { ...query, ...paginate(query) });
  return { items, pagination: pageMeta(query, total) };
}

async function load(venue, id) {
  const fb = await feedbackRepo.findById(venue.id, id);
  if (!fb) throw ApiError.notFound('Feedback not found', 'FEEDBACK_NOT_FOUND');
  return fb;
}

export const get = (venue, id) => load(venue, id);

export async function setSentiment(actor, venue, id, sentiment) {
  await load(venue, id);
  await feedbackRepo.updateSentiment(venue.id, id, sentiment);
  await audit.record(actor, 'feedback.sentiment', 'feedback', id, { sentiment });
  return load(venue, id);
}

export async function remove(actor, venue, id) {
  await load(venue, id);
  await feedbackRepo.remove(venue.id, id);
  await audit.record(actor, 'feedback.delete', 'feedback', id);
}
