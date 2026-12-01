import { bool, json } from '../utils/mappers.js';

const opt = (v) => (v === null || v === undefined ? undefined : v);

export function mapCategory(row) {
  return {
    id: row.id,
    venueId: row.venue_id,
    name: row.name,
    nameMr: opt(row.name_mr),
    slug: row.slug,
    group: row.group_code,
    subCategories: json(row.sub_categories, []),
    subCategoriesMr: json(row.sub_categories_mr, undefined),
    description: row.description,
    descriptionMr: opt(row.description_mr),
    order: row.sort_order,
    isActive: bool(row.is_active),
    itemCount: row.item_count === undefined ? undefined : Number(row.item_count),
  };
}

export function mapMenuItem(row) {
  return {
    id: row.id,
    venueId: row.venue_id,
    name: row.name,
    nameMr: opt(row.name_mr),
    description: row.description,
    descriptionMr: opt(row.description_mr),
    categoryId: row.category_id,
    subCategory: opt(row.sub_category),
    subCategoryMr: opt(row.sub_category_mr),
    price: Number(row.price),
    vatRate: Number(row.vat_rate),
    image: row.image_url,
    dietaryTags: json(row.dietary_tags, []),
    allergens: json(row.allergens, []),
    mayContainAllergens: json(row.may_contain_allergens, undefined),
    spiceLevel: opt(row.spice_level),
    portionSize: opt(row.portion_size),
    isAvailable: bool(row.is_available),
    viewsCount: row.views_count,
  };
}
