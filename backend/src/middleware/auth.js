import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { can } from '../constants/permissions.js';
import * as userRepo from '../repositories/user.repository.js';

export function signAccessToken(user) {
  return jwt.sign({ role: user.role, org: user.organizationId }, env.auth.jwtSecret, {
    subject: user.id,
    expiresIn: `${env.auth.accessTtlMinutes}m`,
    algorithm: 'HS256',
  });
}

/** Verifies the bearer token and loads the *current* user so role/status changes apply immediately. */
export async function authenticate(req, _res, next) {
  try {
    const header = req.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) throw ApiError.unauthorized();

    let payload;
    try {
      payload = jwt.verify(token, env.auth.jwtSecret, { algorithms: ['HS256'] });
    } catch (err) {
      throw ApiError.unauthorized(
        err.name === 'TokenExpiredError' ? 'Session expired' : 'Invalid authentication token',
        err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN'
      );
    }

    const user = await userRepo.findById(payload.sub);
    if (!user || user.status !== 'Active') throw ApiError.unauthorized('Account is not active', 'ACCOUNT_INACTIVE');
    if (user.orgStatus !== 'active') throw ApiError.forbidden('This organization is suspended. Please contact Hospitalia support.', 'ORGANIZATION_SUSPENDED');

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

/** Authorization is separate from authentication: checks the role->permission matrix. */
export const requirePermission = (permission) => (req, _res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!can(req.user.role, permission)) return next(ApiError.forbidden());
  next();
};
