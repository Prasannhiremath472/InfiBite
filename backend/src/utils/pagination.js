import { z } from 'zod';

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export function paginate({ page, limit }) {
  return { limit, offset: (page - 1) * limit };
}

export function pageMeta({ page, limit }, total) {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

/** Build a safe ORDER BY from a whitelist so user input never reaches SQL as an identifier. */
export function safeOrder(sortBy, sortOrder, allowed, fallback) {
  const column = allowed[sortBy] ?? allowed[fallback];
  const dir = String(sortOrder).toLowerCase() === 'asc' ? 'ASC' : 'DESC';
  return `${column} ${dir}`;
}

/** Escape LIKE wildcards in user search text. */
export const likeEscape = (s) => s.replace(/[\%_]/g, (c) => `\${c}`);
