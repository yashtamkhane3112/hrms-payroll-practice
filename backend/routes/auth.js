import { Router } from 'express';
import { z } from 'zod';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { readData, writeData } from '../utils/dataStore.js';
import { resolveUserAccess } from '../utils/rbacService.js';
import { verifyPassword } from '../utils/passwords.js';
import { validate } from '../middleware/validation.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

router.post('/login', validate(loginSchema), async (req, res) => {
  const { email, password } = req.body;
  const users = await readData('users');
  const user = users.find(u => u.email === email);
  // Passwords are stored hashed (scrypt). The plain-text fallback only covers
  // demo rows created before hashing existed.
  const passwordOk = user
    ? (user.passwordHash ? verifyPassword(password, user.passwordHash) : user.password === password)
    : false;

  if (!passwordOk) {
    return res.status(401).json({
      success: false,
      error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' },
      statusCode: 401
    });
  }

  // CONCEPT: Auth response shape with normalized RBAC
  // users.json now only stores identity (id/email/password/name). Role and
  // permissions come from the join tables at login time.
  // PRODUCTION NOTE: passwords are plain text here ONLY because this is a mock
  // API for learning. Real systems hash with bcrypt/argon2 — never store or log
  // the raw password.
  const access = await resolveUserAccess(user.id);
  const userDto = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: access.roles[0] ?? null,
    roles: access.roles,
    permissions: access.permissions
  };
  // JWT carries identity only. Permissions are resolved per-request from tables
  // (see middleware/auth.js) so permission changes take effect immediately.
  const accessToken = generateAccessToken(userDto);
  const refreshToken = generateRefreshToken(user);

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  res.json({
    success: true,
    data: {
      user: userDto,
      accessToken
    }
  });
});

router.post('/refresh', async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;
  if (!refreshToken) {
    return res.status(401).json({
      success: false,
      error: { code: 'NO_REFRESH_TOKEN', message: 'Refresh token not provided' },
      statusCode: 401
    });
  }

  try {
    const payload = verifyRefreshToken(refreshToken);
    const users = await readData('users');
    const user = users.find(u => u.id === payload.sub);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: 'User no longer exists' },
        statusCode: 401
      });
    }

    // Same as login: resolve role/permissions from tables for the response.
    const access = await resolveUserAccess(user.id);
    const userDto = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: access.roles[0] ?? null,
      roles: access.roles,
      permissions: access.permissions
    };
    const newAccessToken = generateAccessToken(userDto);
    const newRefreshToken = generateRefreshToken(user);

    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.json({
      success: true,
      data: {
        user: userDto,
        accessToken: newAccessToken
      }
    });
  } catch {
    res.clearCookie('refreshToken');
    return res.status(401).json({
      success: false,
      error: { code: 'INVALID_REFRESH_TOKEN', message: 'Invalid or expired refresh token' },
      statusCode: 401
    });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('refreshToken');
  res.json({ success: true, data: { message: 'Logged out successfully' } });
});

router.get('/me', authMiddleware, async (req, res) => {
  const users = await readData('users');
  const user = users.find(u => u.id === req.user.sub);

  if (!user) {
    return res.status(404).json({
      success: false,
      error: { code: 'USER_NOT_FOUND', message: 'User not found' },
      statusCode: 404
    });
  }

  // req.user already has table-resolved role/permissions from authMiddleware,
  // so /me always reflects the current state of the RBAC tables.
  const userDto = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: req.user.role,
    roles: req.user.roles,
    permissions: req.user.permissions
  };
  res.json({ success: true, data: { user: userDto } });
});

export default router;