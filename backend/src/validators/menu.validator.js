import { z } from 'zod';
import {
  DIETARY_TAGS, UK_ALLERGENS, boolQuery, idParams, idSchema, nonEmptyPatch, optionalText, text, urlOrPath,
} from './common.js';

const allergen = z.enum(UK_ALLERGENS);
const dietary = z.enum(DIETARY_TAGS);

// ---- categories ----
const categoryFields = {
  name: text(120),
  nameMr: optionalText(120),
  slug: z.string().trim().toLowerCase().regex(/^[\p{L}\p{N}]+(-[\p{L}\p{N}]+)*$/u).max(120),
  group: z.enum(['HOT', 'FOOD', 'COLD']),
  subCategories: z.array(text(120)).max(30),
  subCategoriesMr: z.array(text(120)).max(30),
  description: optionalText(500),
  descriptionMr: optionalText(500),
  order: z.number().int().min(0).max(100000),
  isActive: z.boolean(),
};

export const categoryParams = idParams('venueId', 'categoryId');
export const venueParams = idParams('venueId');

export const createCategoryBody = z.object({
  name: categoryFields.name,
  nameMr: categoryFields.nameMr.optional(),
  slug: categoryFields.slug.optional(),
  group: categoryFields.group,
  subCategories: categoryFields.subCategories.optional(),
  subCategoriesMr: categoryFields.subCategoriesMr.optional(),
  description: categoryFields.description.optional(),
  descriptionMr: categoryFields.descriptionMr.optional(),
  isActive: categoryFields.isActive.optional(),
}).strict();

export const updateCategoryBody = nonEmptyPatch(z.object({
  name: categoryFields.name.optional(),
  nameMr: categoryFields.nameMr.optional(),
  slug: categoryFields.slug.optional(),
  group: categoryFields.group.optional(),
  subCategories: categoryFields.subCategories.optional(),
  subCategoriesMr: categoryFields.subCategoriesMr.optional(),
  description: categoryFields.description.optional(),
  descriptionMr: categoryFields.descriptionMr.optional(),
  isActive: categoryFields.isActive.optional(),
}).strict());

export const reorderCategoriesBody = z.object({
  categoryIds: z.array(idSchema).min(1).max(200),
}).strict();

// ---- items ----
const itemFields = {
  categoryId: idSchema,
  name: text(160),
  nameMr: optionalText(160),
  description: optionalText(1000),
  descriptionMr: optionalText(1000),
  subCategory: optionalText(120),
  subCategoryMr: optionalText(120),
  price: z.number().min(0).max(1_000_000).multipleOf(0.01),
  vatRate: z.number().min(0).max(1),
  image: urlOrPath(),
  dietaryTags: z.array(dietary).max(DIETARY_TAGS.length),
  allergens: z.array(allergen).max(UK_ALLERGENS.length),
  mayContainAllergens: z.array(allergen).max(UK_ALLERGENS.length),
  spiceLevel: z.number().int().min(0).max(3),
  portionSize: optionalText(80),
  isAvailable: z.boolean(),
};

export const itemParams = idParams('venueId', 'itemId');

export const createItemBody = z.object({
  categoryId: itemFields.categoryId,
  name: itemFields.name,
  nameMr: itemFields.nameMr.optional(),
  description: itemFields.description.optional(),
  descriptionMr: itemFields.descriptionMr.optional(),
  subCategory: itemFields.subCategory.optional(),
  subCategoryMr: itemFields.subCategoryMr.optional(),
  price: itemFields.price,
  vatRate: itemFields.vatRate.optional(),
  image: itemFields.image.optional(),
  dietaryTags: itemFields.dietaryTags.optional(),
  allergens: itemFields.allergens.optional(),
  mayContainAllergens: itemFields.mayContainAllergens.optional(),
  spiceLevel: itemFields.spiceLevel.optional(),
  portionSize: itemFields.portionSize.optional(),
  isAvailable: itemFields.isAvailable.optional(),
}).strict();

export const updateItemBody = nonEmptyPatch(z.object({
  categoryId: itemFields.categoryId.optional(),
  name: itemFields.name.optional(),
  nameMr: itemFields.nameMr.optional(),
  description: itemFields.description.optional(),
  descriptionMr: itemFields.descriptionMr.optional(),
  subCategory: itemFields.subCategory.optional(),
  subCategoryMr: itemFields.subCategoryMr.optional(),
  price: itemFields.price.optional(),
  vatRate: itemFields.vatRate.optional(),
  image: itemFields.image.optional(),
  dietaryTags: itemFields.dietaryTags.optional(),
  allergens: itemFields.allergens.optional(),
  mayContainAllergens: itemFields.mayContainAllergens.optional(),
  spiceLevel: itemFields.spiceLevel.optional(),
  portionSize: itemFields.portionSize.optional(),
  isAvailable: itemFields.isAvailable.optional(),
}).strict());

/** Staff-level quick toggle. */
export const availabilityBody = z.object({ isAvailable: z.boolean() }).strict();

export const listItemsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  search: z.string().trim().max(100).optional(),
  categoryId: idSchema.optional(),
  available: boolQuery.optional(),
  dietary: dietary.optional(),
  excludeAllergen: allergen.optional(),
  sortBy: z.enum(['name', 'price', 'views', 'created']).default('created'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});
