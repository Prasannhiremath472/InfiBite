import { ApiError } from '../utils/ApiError.js';

/**
 * Validate req.body / req.query / req.params against zod schemas.
 * Parsed (and stripped) values replace the originals so handlers only see whitelisted fields.
 */
export const validate = (schemas) => (req, _res, next) => {
  for (const part of ['params', 'query', 'body']) {
    const schema = schemas[part];
    if (!schema) continue;
    const result = schema.safeParse(req[part] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        field: i.path.join('.') || part,
        message: i.message,
      }));
      return next(new ApiError(422, 'VALIDATION_ERROR', 'Validation failed', details));
    }
    req[part] = result.data;
  }
  next();
};
