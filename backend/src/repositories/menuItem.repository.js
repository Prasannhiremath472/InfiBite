import { pool, exec } from '../config/database.js';
import { likeEscape, safeOrder } from '../utils/pagination.js';
import { toJson } from '../utils/mappers.js';
import { mapMenuItem } from '../models/menu.model.js';

const SORT_COLUMNS = {
  name: 'i.name',
  price: 'i.price',
  views: 'i.views_count',
  created: 'i.created_at',
};

/** Paginated, filtered list. All filter values are bound parameters; sort column comes from a whitelist. */
export async function list(venueId, f) {
  const where = ['i.venue_id = ?'];
  const params = [venueId];

  if (f.categoryId) { where.push('i.category_id = ?'); params.push(f.categoryId); }
  if (f.available !== undefined) { where.push('i.is_available = ?'); params.push(f.available ? 1 : 0); }
  if (f.dietary) { where.push('JSON_CONTAINS(i.dietary_tags, JSON_QUOTE(?))'); params.push(f.dietary); }
  if (f.excludeAllergen) { where.push('NOT JSON_CONTAINS(i.allergens, JSON_QUOTE(?))'); params.push(f.excludeAllergen); }
  if (f.search) {
    where.push('(i.name LIKE ? OR i.name_mr LIKE ? OR i.description LIKE ?)');
    const like = `%${likeEscape(f.search)}%`;
    params.push(like, like, like);
  }

  const whereSql = where.join(' AND ');
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM menu_items i WHERE ${whereSql}`, params);
  const order = safeOrder(f.sortBy, f.sortOrder, SORT_COLUMNS, 'created');
  const [rows] = await pool.query(
    `SELECT i.* FROM menu_items i WHERE ${whereSql} ORDER BY ${order}, i.id ASC LIMIT ? OFFSET ?`,
    [...params, f.limit, f.offset]
  );
  return { items: rows.map(mapMenuItem), total };
}

/** Every item of a venue (guest menu). */
export async function listAll(venueId, { onlyAvailableCategories = false } = {}) {
  const [rows] = await pool.query(
    `SELECT i.* FROM menu_items i
     ${onlyAvailableCategories ? 'JOIN menu_categories c ON c.id = i.category_id AND c.is_active = 1' : ''}
     WHERE i.venue_id = ? ORDER BY i.created_at ASC, i.id ASC`,
    [venueId]
  );
  return rows.map(mapMenuItem);
}

export async function findById(venueId, id, conn) {
  const [rows] = await exec(conn).query('SELECT * FROM menu_items WHERE venue_id = ? AND id = ? LIMIT 1', [venueId, id]);
  return rows[0] ? mapMenuItem(rows[0]) : null;
}

/** Items of a venue by id (used to price orders from trusted DB values). */
export async function findManyByIds(venueId, ids, conn) {
  if (!ids.length) return [];
  const [rows] = await exec(conn).query('SELECT * FROM menu_items WHERE venue_id = ? AND id IN (?)', [venueId, ids]);
  return rows.map(mapMenuItem);
}

function values(i) {
  return [
    i.categoryId, i.name, i.nameMr ?? null, i.description ?? '', i.descriptionMr ?? null, i.subCategory ?? null,
    i.subCategoryMr ?? null, i.price, i.vatRate ?? 0, i.image ?? '', toJson(i.dietaryTags ?? []),
    toJson(i.allergens ?? []), toJson(i.mayContainAllergens), i.spiceLevel ?? null, i.portionSize ?? null,
    i.isAvailable ? 1 : 0,
  ];
}

export async function insert(conn, i) {
  await conn.query(
    `INSERT INTO menu_items (id, venue_id, category_id, name, name_mr, description, description_mr, sub_category,
       sub_category_mr, price, vat_rate, image_url, dietary_tags, allergens, may_contain_allergens, spice_level,
       portion_size, is_available, views_count)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [i.id, i.venueId, ...values(i), i.viewsCount ?? 0]
  );
}

export async function update(conn, i) {
  await conn.query(
    `UPDATE menu_items SET category_id=?, name=?, name_mr=?, description=?, description_mr=?, sub_category=?,
       sub_category_mr=?, price=?, vat_rate=?, image_url=?, dietary_tags=?, allergens=?, may_contain_allergens=?,
       spice_level=?, portion_size=?, is_available=? WHERE id = ? AND venue_id = ?`,
    [...values(i), i.id, i.venueId]
  );
}

export async function remove(venueId, id) {
  await pool.query('DELETE FROM menu_items WHERE id = ? AND venue_id = ?', [id, venueId]);
}

export async function incrementViews(venueId, id) {
  await pool.query('UPDATE menu_items SET views_count = views_count + 1 WHERE id = ? AND venue_id = ?', [id, venueId]);
}

export async function countInCategory(categoryId, conn) {
  const [rows] = await exec(conn).query('SELECT COUNT(*) AS c FROM menu_items WHERE category_id = ?', [categoryId]);
  return rows[0].c;
}
