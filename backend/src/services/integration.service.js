import * as integrationRepo from '../repositories/integration.repository.js';
import * as audit from './audit.service.js';

export const KNOWN = ['applewallet', 'googlewallet', 'lightspeed', 'square', 'toast', 'mailchimp'];

export async function list(venue) {
  const stored = await integrationRepo.list(venue.id);
  return Object.fromEntries(KNOWN.map((k) => [k, stored[k] ?? false]));
}

export async function setConnected(actor, venue, integration, connected) {
  await integrationRepo.setConnected(venue.id, integration, connected);
  await audit.record(actor, connected ? 'integration.connect' : 'integration.disconnect', 'integration', integration, {
    venueId: venue.id,
  });
  return list(venue);
}
