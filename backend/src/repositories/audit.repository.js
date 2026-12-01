import { pool, exec } from '../config/database.js';
import { iso, json, toJson } from '../utils/mappers.js';

export async function insert(entry, conn) {
  await exec(conn).query(
    `INSERT INTO audit_logs (organization_id, user_id, action, entity_type, entity_id, metadata, ip_address)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      entry.organizationId, entry.userId ?? null, entry.action, entry.entityType, entry.entityId ?? null,
      toJson(entry.metadata), entry.ip ?? null,
    ]
  );
}

export async function list(organizationId, { limit, offset }) {
  const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM audit_logs WHERE organization_id = ?', [organizationId]);
  const [rows] = await pool.query(
    `SELECT a.*, u.name AS user_name FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id
     WHERE a.organization_id = ? ORDER BY a.id DESC LIMIT ? OFFSET ?`,
    [organizationId, limit, offset]
  );
  return {
    total,
    items: rows.map((r) => ({
      id: r.id,
      action: r.action,
      entityType: r.entity_type,
      entityId: r.entity_id,
      metadata: json(r.metadata, {}),
      user: r.user_name ?? null,
      ipAddress: r.ip_address,
      createdAt: iso(r.created_at),
    })),
  };
}
