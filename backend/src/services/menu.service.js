import { withTransaction } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { newId } from '../utils/security.js';
import { slugify } from '../utils/mappers.js';
import { pageMeta, paginate } from '../utils/pagination.js';
import * as categoryRepo from '../repositories/category.repository.js';
import * as itemRepo from '../repositories/menuItem.repository.js';
import * as audit from './audit.service.js';

// ---------------- categories ----------------

export const listCategories = (venue) => categoryRepo.list(venue.id);

async function uniqueSlug(venueId, base, exceptId = '') {
  let slug = base || 'category';
  for (let n = 2; await categoryRepo.slugExists(venueId, slug, exceptId); n += 1) slug = `${base}-${n}`;
  return slug;
}

export async function createCategory(actor, venue, body) {
  const id = newId();
  const slug = body.slug
    ? body.slug
    : await uniqueSlug(venue.id, slugify(body.name));
  if (body.slug && (await categoryRepo.slugExists(venue.id, slug))) {
    throw ApiError.conflict('A category with this slug already exists', 'CATEGORY_SLUG_TAKEN');
  }
  await withTransaction(async (conn) => {
    await categoryRepo.insert(conn, {
      id, venueId: venue.id, slug, order: await categoryRepo.nextOrder(venue.id, conn),
      name: body.name, nameMr: body.nameMr, group: body.group, subCategories: body.subCategories ?? [],
      subCategoriesMr: body.subCategoriesMr, description: body.description ?? '', descriptionMr: body.descriptionMr,
      isActive: body.isActive ?? true,
    });
  });
  await audit.record(actor, 'menu_category.create', 'menu_category', id, { venueId: venue.id });
  return categoryRepo.findById(venue.id, id);
}

async function loadCategory(venue, id) {
  const category = await categoryRepo.findById(venue.id, id);
  if (!category) throw ApiError.notFound('Category not found', 'CATEGORY_NOT_FOUND');
  return category;
}

export async function updateCategory(actor, venue, id, patch) {
  const current = await loadCategory(venue, id);
  if (patch.slug && patch.slug !== current.slug && (await categoryRepo.slugExists(venue.id, patch.slug, id))) {
    throw ApiError.conflict('A category with this slug already exists', 'CATEGORY_SLUG_TAKEN');
  }
  await withTransaction((conn) => categoryRepo.update(conn, { ...current, ...patch, id, venueId: venue.id }));
  await audit.record(actor, 'menu_category.update', 'menu_category', id, { fields: Object.keys(patch) });
  return categoryRepo.findById(venue.id, id);
}

export async function deleteCategory(actor, venue, id) {
  await loadCategory(venue, id);
  if ((await itemRepo.countInCategory(id)) > 0) {
    throw ApiError.conflict('Move or delete the items in this category first', 'CATEGORY_HAS_ITEMS');
  }
  await categoryRepo.remove(venue.id, id);
  await audit.record(actor, 'menu_category.delete', 'menu_category', id);
}

export async function reorderCategories(actor, venue, categoryIds) {
  const existing = await categoryRepo.listIds(venue.id);
  const unique = new Set(categoryIds);
  if (unique.size !== categoryIds.length || unique.size !== existing.length || !existing.every((e) => unique.has(e))) {
    throw ApiError.unprocessable('categoryIds must list every category of this venue exactly once', 'INVALID_ORDER');
  }
  await withTransaction((conn) => categoryRepo.reorder(conn, venue.id, categoryIds));
  await audit.record(actor, 'menu_category.reorder', 'venue', venue.id);
  return categoryRepo.list(venue.id);
}

// ---------------- items ----------------

export async function listItems(venue, query) {
  const { items, total } = await itemRepo.list(venue.id, { ...query, ...paginate(query) });
  return { items, pagination: pageMeta(query, total) };
}

async function loadItem(venue, id) {
  const item = await itemRepo.findById(venue.id, id);
  if (!item) throw ApiError.notFound('Menu item not found', 'ITEM_NOT_FOUND');
  return item;
}

export const getItem = (venue, id) => loadItem(venue, id);

async function assertCategoryInVenue(venue, categoryId) {
  if (!(await categoryRepo.findById(venue.id, categoryId))) {
    throw ApiError.unprocessable('Category does not belong to this venue', 'INVALID_CATEGORY');
  }
}

export async function createItem(actor, venue, body) {
  await assertCategoryInVenue(venue, body.categoryId);
  const id = newId();
  await withTransaction((conn) => itemRepo.insert(conn, { ...body, id, venueId: venue.id, isAvailable: body.isAvailable ?? true }));
  await audit.record(actor, 'menu_item.create', 'menu_item', id, { venueId: venue.id });
  return itemRepo.findById(venue.id, id);
}

export async function updateItem(actor, venue, id, patch) {
  const current = await loadItem(venue, id);
  if (patch.categoryId && patch.categoryId !== current.categoryId) await assertCategoryInVenue(venue, patch.categoryId);
  await withTransaction((conn) => itemRepo.update(conn, { ...current, ...patch, id, venueId: venue.id }));
  await audit.record(actor, 'menu_item.update', 'menu_item', id, { fields: Object.keys(patch) });
  return itemRepo.findById(venue.id, id);
}

export async function setAvailability(actor, venue, id, isAvailable) {
  const current = await loadItem(venue, id);
  await withTransaction((conn) => itemRepo.update(conn, { ...current, isAvailable }));
  await audit.record(actor, 'menu_item.availability', 'menu_item', id, { isAvailable });
  return itemRepo.findById(venue.id, id);
}

export async function duplicateItem(actor, venue, id) {
  const source = await loadItem(venue, id);
  const copyId = newId();
  const name = `${source.name} (Copy)`.slice(0, 160);
  await withTransaction((conn) => itemRepo.insert(conn, { ...source, id: copyId, name, viewsCount: 0 }));
  await audit.record(actor, 'menu_item.duplicate', 'menu_item', copyId, { from: id });
  return itemRepo.findById(venue.id, copyId);
}

export async function deleteItem(actor, venue, id) {
  await loadItem(venue, id);
  await itemRepo.remove(venue.id, id);
  await audit.record(actor, 'menu_item.delete', 'menu_item', id);
}
