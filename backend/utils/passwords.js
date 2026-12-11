import { randomBytes, scryptSync, timingSafeEqual } from 'crypto';

// Password hashing with Node's built-in scrypt (no extra dependency).
// Stored format: "<saltHex>:<hashHex>" — the plain password is never stored.

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const separator = stored.indexOf(':');
  if (separator < 0) return false;
  const salt = stored.slice(0, separator);
  const expected = Buffer.from(stored.slice(separator + 1), 'hex');
  if (expected.length === 0) return false;
  const candidate = scryptSync(password, salt, expected.length);
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}
