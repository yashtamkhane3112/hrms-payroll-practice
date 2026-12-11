import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { resetAllData } from './utils/dataStore.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import employeeRoutes from './routes/employees.js';
import departmentRoutes from './routes/departments.js';
import attendanceRoutes from './routes/attendance.js';
import leaveRoutes from './routes/leaves.js';
import dashboardRoutes from './routes/dashboard.js';
import rbacRoutes from './routes/rbac.js';
import payrollRoutes from './routes/payroll.js';

const app = express();
const PORT = process.env.PORT || 4000;

// CONCEPT: Defense-in-depth headers
// Helmet sets safe defaults (nosniff, frameguard, HSTS in production, etc.).
// crossOriginResourcePolicy is relaxed because this API is consumed by the
// Vite dev server on a different origin.
app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: false }));

app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true
}));
// Cap request bodies: this API only accepts small JSON documents.
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// Simple request logging: method, path, status and duration per request.
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`);
  });
  next();
});

// CONCEPT: Login brute-force protection
// A sliding window per IP: 50 attempts / 15 minutes. Successful logins also
// count in this simple setup; a production system would combine an IP limiter
// with a per-account limiter and progressive delays.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Too many login attempts. Try again later.' },
    statusCode: 429
  }
});
app.use('/api/auth/login', loginLimiter);

app.get('/api/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
});

app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/rbac', rbacRoutes);
app.use('/api/payroll', payrollRoutes);

app.post('/api/admin/reset', async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'Not allowed in production' },
      statusCode: 403
    });
  }
  await resetAllData();
  res.json({ success: true, data: { message: 'Data reset to seed values' } });
});

app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log(`HRMS Mock API running on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
  console.log(`CORS origin: ${process.env.CORS_ORIGIN || 'http://localhost:5173'}`);
});

// CONCEPT: Graceful shutdown
// Stop accepting connections, let in-flight requests finish, then exit.
// The unref'd timer guarantees the process eventually dies if a client hangs.
function shutdown(signal) {
  console.log(`${signal} received — closing HTTP server`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

export default app;