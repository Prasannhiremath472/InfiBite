/** Helpers shared by repositories when turning DB rows into API objects. */

export const iso = (d) => (d ? new Date(d).toISOString() : null);

export const bool = (v) => v === 1 || v === true;

/** mysql2 parses JSON columns already, but fall back for string payloads. */
export function json(value, fallback) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }
  return value;
}

/** Serialise a value for a JSON column (null stays NULL). */
export const toJson = (value) => (value === undefined || value === null ? null : JSON.stringify(value));

/** Drop keys whose value is undefined/null so optional fields are omitted from responses. */
export function compact(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null));
}

export function slugify(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
