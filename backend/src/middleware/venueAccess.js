import { ApiError } from '../utils/ApiError.js';
import { ALL_VENUES_ROLES } from '../constants/permissions.js';
import * as venueRepo from '../repositories/venue.repository.js';

/**
 * Tenant isolation: resolves :venueId and proves the authenticated user may access it.
 * The organization is taken from the authenticated user, never from the request.
 * Out-of-tenant venues return 404 so ids cannot be probed.
 */
export async function loadVenue(req, _res, next) {
  try {
    const venue = await venueRepo.findByIdInOrganization(req.params.venueId, req.user.organizationId);
    if (!venue) throw ApiError.notFound('Venue not found', 'VENUE_NOT_FOUND');

    if (!ALL_VENUES_ROLES.has(req.user.role)) {
      const allowed = await venueRepo.isUserAssigned(req.user.id, venue.id);
      if (!allowed) throw ApiError.notFound('Venue not found', 'VENUE_NOT_FOUND');
    }
    req.venue = venue;
    next();
  } catch (err) {
    next(err);
  }
}
