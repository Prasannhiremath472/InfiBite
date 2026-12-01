import crypto from 'node:crypto';

export const newId = () => crypto.randomUUID();

/** URL-safe random token (returned to the client once, only its hash is stored). */
export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString('base64url');

export const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');
