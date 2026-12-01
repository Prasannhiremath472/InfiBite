import * as auditRepo from '../repositories/audit.repository.js';

/**
 * Record a security-relevant action. Never throws: an audit failure must not break the user's request.
 * `actor` is `{ user, ip }` as built by the controllers.
 */
export async function record(actor, action, entityType, entityId, metadata) {
  try {
    await auditRepo.insert({
      organizationId: actor.user.organizationId,
      userId: actor.user.id,
      action,
      entityType,
      entityId,
      metadata,
      ip: actor.ip,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Failed to write audit log', err.message);
  }
}

export const listLogs = (organizationId, paging) => auditRepo.list(organizationId, paging);
