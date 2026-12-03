import { newId } from '../utils/security.js';
import * as repo from '../repositories/platform.repository.js';

/**
 * Append to the platform audit trail. Never throws: an audit failure must not break the action.
 * `actor` is `{ user, ip }` where user is the platform staff member.
 */
export async function recordPlatformAudit(actor, category, event, details, extra = {}) {
  try {
    await repo.insertAudit({
      actorId: actor.user.id, actorName: actor.user.name, actorRole: actor.user.role, category, event, details, ip: actor.ip,
      organizationId: extra.organizationId, clientName: extra.clientName, entityType: extra.entityType, entityId: extra.entityId,
    }, extra.conn);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Failed to write platform audit log', err.message);
  }
}

export async function notify(type, title, message, conn) {
  try {
    await repo.insertNotification({ id: newId(), type, title, message }, conn);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Failed to write platform notification', err.message);
  }
}
