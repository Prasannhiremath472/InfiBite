import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import * as platformRepo from '../repositories/platform.repository.js';

const AUDIENCE = 'platform';

/** Platform tokens carry aud=platform, so a venue-admin token can never open the console (and vice versa). */
export function signPlatformToken(user) {
  return jwt.sign({ role: user.role }, env.auth.jwtSecret, {
    subject: user.id,
    audience: AUDIENCE,
    expiresIn: `${env.auth.accessTtlMinutes}m`,
    algorithm: 'HS256',
  });
}

export async function authenticatePlatform(req, _res, next) {
  try {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw ApiError.unauthorized();
    let payload;
    try {
      payload = jwt.verify(token, env.auth.jwtSecret, { algorithms: ['HS256'], audience: AUDIENCE });
    } catch (err) {
      throw ApiError.unauthorized(
        err.name === 'TokenExpiredError' ? 'Session expired' : 'Invalid authentication token',
        err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN'
      );
    }
    const user = await platformRepo.findUserById(payload.sub);
    if (!user || user.status !== 'Active') throw ApiError.unauthorized('Account is not active', 'ACCOUNT_INACTIVE');
    req.platformUser = user;
    req.permissions = new Set(await platformRepo.permissionsOf(user.role)); // read live so role changes apply at once
    next();
  } catch (err) {
    next(err);
  }
}

export const requirePlatformPermission = (permission) => (req, _res, next) => {
  if (!req.platformUser) return next(ApiError.unauthorized());
  if (!req.permissions.has(permission)) return next(ApiError.forbidden('Your role does not allow this action', 'FORBIDDEN'));
  next();
};
