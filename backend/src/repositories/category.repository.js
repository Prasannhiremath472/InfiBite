import { pool, exec } from '../config/database.js';
import { toJson } from '../utils/mappers.js';
import { mapCategory } from '../models/menu.model.js';

const SELECT = `SELECT c.*, (SELECT COUNT(*) FROM menu_items i WHERE i.category_id = c.id) AS item_count
                FROM menu_categories c`;

export async function list(venueId, { activeOnly = false } = {}) {
  const [rows] = await pool.query(
    `${SELECT} WHERE c.venue_id = ? ${activeOnly ? 'AND c.is_active = 1' : ''} ORDER BY c.sort_order ASC, c.created_at ASC`,
    [venueId]
  );
  return rows.map(mapCategory);
}

export async function findById(venueId, id, conn) {
  const [rows] = await exec(conn).query(`${SELECT} WHERE c.venue_id = ? AND c.id = ? LIMIT 1`, [venueId, id]);
  return rows[0] ? mapCategory(rows[0]) : null;
}

export async function slugExists(venueId, slug, exceptId = '', conn) {
  const [rows] = await exec(conn).query('SELECT 1 FROM menu_categories WHERE venue_id = ? AND slug = ? AND id <> ? LIMIT 1', [
    venueId, slug, exceptId,
  ]);
  return rows.length > 0;
}

export async function nextOrder(venueId, conn) {
  const [rows] = await exec(conn).query('SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM menu_categories WHERE venue_id = ?', [venueId]);
  return Number(rows[0].next);
}

export async function insert(conn, c) {
  await conn.query(
    `INSERT INTO menu_categories (id, venue_id, name, name_mr, slug, group_code, sub_categories, sub_categories_mr,
       description, description_mr, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      c.id, c.venueId, c.name, c.nameMr ?? null, c.slug, c.group, toJson(c.subCategories ?? []),
      toJson(c.subCategoriesMr), c.description ?? '', c.descriptionMr ?? null, c.order, c.isActive ? 1 : 0,
    ]
  );
}

export async function update(conn, c) {
  await conn.query(
    `UPDATE menu_categories SET name=?, name_mr=?, slug=?, group_code=?, sub_categories=?, sub_categories_mr=?,
       description=?, description_mr=?, sort_order=?, is_active=? WHERE id = ? AND venue_id = ?`,
    [
      c.name, c.nameMr ?? null, c.slug, c.group, toJson(c.subCategories ?? []), toJson(c.subCategoriesMr),
      c.description ?? '', c.descriptionMr ?? null, c.order, c.isActive ? 1 : 0, c.id, c.venueId,
    ]
  );
}

export async function remove(venueId, id) {
  await pool.query('DELETE FROM menu_categories WHERE id = ? AND venue_id = ?', [id, venueId]);
}

/** Persist a new ordering: position in `ids` becomes the sort_order (1-based). */
export async function reorder(conn, venueId, ids) {
  for (let i = 0; i < ids.length; i += 1) {
    await conn.query('UPDATE menu_categories SET sort_order = ? WHERE id = ? AND venue_id = ?', [i + 1, ids[i], venueId]);
  }
}

export async function listIds(venueId, conn) {
  const [rows] = await exec(conn).query('SELECT id FROM menu_categories WHERE venue_id = ?', [venueId]);
  return rows.map((r) => r.id);
}
