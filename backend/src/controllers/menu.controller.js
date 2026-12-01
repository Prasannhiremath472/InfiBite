import { asyncHandler } from '../utils/asyncHandler.js';
import { created, noContent, ok } from '../utils/response.js';
import * as menu from '../services/menu.service.js';

const actorOf = (req) => ({ user: req.user, ip: req.ip });

// categories
export const listCategories = asyncHandler(async (req, res) => ok(res, await menu.listCategories(req.venue)));
export const createCategory = asyncHandler(async (req, res) =>
  created(res, await menu.createCategory(actorOf(req), req.venue, req.body), 'Category created'));
export const updateCategory = asyncHandler(async (req, res) =>
  ok(res, await menu.updateCategory(actorOf(req), req.venue, req.params.categoryId, req.body), 'Category updated'));
export const deleteCategory = asyncHandler(async (req, res) => {
  await menu.deleteCategory(actorOf(req), req.venue, req.params.categoryId);
  noContent(res);
});
export const reorderCategories = asyncHandler(async (req, res) =>
  ok(res, await menu.reorderCategories(actorOf(req), req.venue, req.body.categoryIds), 'Categories reordered'));

// items
export const listItems = asyncHandler(async (req, res) => {
  const { items, pagination } = await menu.listItems(req.venue, req.query);
  ok(res, items, 'OK', { pagination });
});
export const getItem = asyncHandler(async (req, res) => ok(res, await menu.getItem(req.venue, req.params.itemId)));
export const createItem = asyncHandler(async (req, res) =>
  created(res, await menu.createItem(actorOf(req), req.venue, req.body), 'Menu item created'));
export const updateItem = asyncHandler(async (req, res) =>
  ok(res, await menu.updateItem(actorOf(req), req.venue, req.params.itemId, req.body), 'Menu item updated'));
export const setAvailability = asyncHandler(async (req, res) =>
  ok(res, await menu.setAvailability(actorOf(req), req.venue, req.params.itemId, req.body.isAvailable), 'Availability updated'));
export const duplicateItem = asyncHandler(async (req, res) =>
  created(res, await menu.duplicateItem(actorOf(req), req.venue, req.params.itemId), 'Menu item duplicated'));
export const deleteItem = asyncHandler(async (req, res) => {
  await menu.deleteItem(actorOf(req), req.venue, req.params.itemId);
  noContent(res);
});
