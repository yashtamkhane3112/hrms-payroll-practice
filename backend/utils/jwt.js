import jwt from 'jsonwebtoken';

// CONCEPT: Secrets from the environment, not the source tree
// What it does: Reads signing secrets from env vars and refuses to start in
// production without strong values.
// Why it matters: A secret committed to source control is a secret for everyone
// who can read the repo. In dev we fall back to a clearly-labeled placeholder so
// the learning setup keeps working out of the box; in production there is no
// fallback — misconfiguration fails fast instead of shipping a known key.

const isProduction = process.env.NODE_ENV === 'production';

function resolveSecret(name, devFallback) {
  const value = process.env[name];
  if (value && value.length >= 32) return value;
  if (isProduction) {
    throw new Error(
      `[jwt] ${name} must be set to a value of at least 32 characters when NODE_ENV=production.`
    );
  }
  if (value) {
    console.warn(`[jwt] ${name} is shorter than 32 characters — insecure for production.`);
    return value;
  }
  console.warn(`[jwt] ${name} is not set — using an insecure development fallback.`);
  return devFallback;
}

const ACCESS_SECRET = resolveSecret(
  'JWT_ACCESS_SECRET',
  'dev-only-access-secret-do-not-use-in-production'
);
const REFRESH_SECRET = resolveSecret(
  'JWT_REFRESH_SECRET',
  'dev-only-refresh-secret-do-not-use-in-production'
);
const ACCESS_TTL = process.env.JWT_ACCESS_TTL || '15m';
const REFRESH_TTL = process.env.JWT_REFRESH_TTL || '7d';

export function generateAccessToken(user) {
  // CONCEPT: Identity token vs. authorization snapshot
  // What it does: Signs ONLY identity claims (sub, email, role as display hint).
  // Why we use it: Permissions used to be baked into the JWT — a snapshot frozen
  // at login time. With normalized RBAC, permissions live in tables and are
  // resolved fresh on every request (middleware/auth.js), so they must NOT be
  // in the token. The `role` claim stays purely for debugging/inspection.
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role
    },
    ACCESS_SECRET,
    { expiresIn: ACCESS_TTL }
  );
}

export function generateRefreshToken(user) {
  return jwt.sign(
    { sub: user.id, type: 'refresh' },
    REFRESH_SECRET,
    { expiresIn: REFRESH_TTL }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, ACCESS_SECRET);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, REFRESH_SECRET);
}

export function decodeToken(token) {
  return jwt.decode(token);
}
