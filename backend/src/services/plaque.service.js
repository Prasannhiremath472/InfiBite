import { withTransaction } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { newId } from '../utils/security.js';
import * as plaqueRepo from '../repositories/plaque.repository.js';
import * as audit from './audit.service.js';

export const list = (venue) => plaqueRepo.list(venue);

async function load(venue, id) {
  const plaque = await plaqueRepo.findById(venue, id);
  if (!plaque) throw ApiError.notFound('Plaque not found', 'PLAQUE_NOT_FOUND');
  return plaque;
}

export const get = (venue, id) => load(venue, id);

export async function create(actor, venue, body) {
  if (await plaqueRepo.codeExists(venue.id, body.code)) {
    throw ApiError.conflict('A plaque with this code already exists', 'PLAQUE_CODE_EXISTS');
  }
  const id = newId();
  await withTransaction((conn) => plaqueRepo.insert(conn, { ...body, id, venueId: venue.id }));
  await audit.record(actor, 'plaque.create', 'plaque', id, { code: body.code });
  return plaqueRepo.findById(venue, id);
}

export async function update(actor, venue, id, patch) {
  const current = await load(venue, id);
  if (patch.code && patch.code !== current.code && (await plaqueRepo.codeExists(venue.id, patch.code, id))) {
    throw ApiError.conflict('A plaque with this code already exists', 'PLAQUE_CODE_EXISTS');
  }
  await withTransaction((conn) => plaqueRepo.update(conn, { ...current, ...patch, id, venueId: venue.id }));
  await audit.record(actor, 'plaque.update', 'plaque', id, { fields: Object.keys(patch) });
  return plaqueRepo.findById(venue, id);
}

export async function remove(actor, venue, id) {
  await load(venue, id);
  await plaqueRepo.remove(venue.id, id);
  await audit.record(actor, 'plaque.delete', 'plaque', id);
}
