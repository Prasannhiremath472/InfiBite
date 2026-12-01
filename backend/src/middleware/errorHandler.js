import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, _res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl.split('?')[0]} not found`, 'ROUTE_NOT_FOUND'));
}

const MYSQL_DUPLICATE = 'ER_DUP_ENTRY';
const MYSQL_FK_PARENT = 'ER_ROW_IS_REFERENCED_2';
const MYSQL_FK_CHILD = 'ER_NO_REFERENCED_ROW_2';

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  let status = 500;
  let errorCode = 'INTERNAL_ERROR';
  let message = 'Something went wrong. Please try again later.';
  let details;

  if (err instanceof ApiError) {
    ({ status, errorCode, message, details } = err);
  } else if (err?.type === 'entity.parse.failed') {
    status = 400;
    errorCode = 'INVALID_JSON';
    message = 'Request body contains invalid JSON';
  } else if (err?.type === 'entity.too.large') {
    status = 413;
    errorCode = 'PAYLOAD_TOO_LARGE';
    message = 'Request body is too large';
  } else if (err?.code === MYSQL_DUPLICATE) {
    status = 409;
    errorCode = 'DUPLICATE_ENTRY';
    message = 'A record with the same unique value already exists';
  } else if (err?.code === MYSQL_FK_PARENT) {
    status = 409;
    errorCode = 'RESOURCE_IN_USE';
    message = 'This record is still referenced by other data';
  } else if (err?.code === MYSQL_FK_CHILD) {
    status = 422;
    errorCode = 'INVALID_REFERENCE';
    message = 'A referenced record does not exist';
  }

  if (status >= 500) {
    (req.log ?? console).error({ err }, 'Unhandled error');
  }

  const body = { success: false, message, errorCode };
  if (details) body.errors = details;
  if (!env.isProduction && status >= 500) body.debug = String(err?.message ?? err);
  res.status(status).json(body);
}
