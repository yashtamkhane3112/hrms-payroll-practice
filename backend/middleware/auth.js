import { verifyAccessToken } from '../utils/jwt.js';
import { buildRequestUser } from '../utils/rbacService.js';

export async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Missing or invalid Authorization header' },
      statusCode: 401
    });
  }

  const token = authHeader.slice(7);
  try {
    const payload = verifyAccessToken(token);
    // CONCEPT: Resolve authorization from data, not from the token.
    // What it does: The JWT only carries identity (sub, email). Permissions are
    // looked up from the normalized RBAC tables on EVERY request.
    // Why we use it: Token claims are a snapshot from login time — if a role's
    // permissions change (or the user's role is reassigned), the change applies
    // immediately instead of after the next re-login/token refresh.
    // Trade-off (taught, not hidden): 4 file reads per request. In production
    // this is a fast DB query or a short-TTL cache; correctness beats the cost.
    req.user = await buildRequestUser(payload);
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: { code: 'TOKEN_EXPIRED', message: 'Access token expired' },
        statusCode: 401
      });
    }
    return res.status(401).json({
      success: false,
      error: { code: 'INVALID_TOKEN', message: 'Invalid access token' },
      statusCode: 401
    });
  }
}

export async function optionalAuthMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice(7);
  try {
    const payload = verifyAccessToken(token);
    // Same resolution as authMiddleware so optional-auth users also get
    // table-driven permissions.
    req.user = await buildRequestUser(payload);
  } catch {
    // Ignore invalid tokens for optional auth
  }
  next();
}