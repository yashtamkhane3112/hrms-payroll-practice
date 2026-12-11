import { Router } from 'express';
import { z } from 'zod';
import { readData, writeData, getNextId } from '../utils/dataStore.js';
import { authMiddleware } from '../middleware/auth.js';
import { requirePermission, requireScopedPermission } from '../middleware/rbac.js';
import { validate, validateQuery } from '../middleware/validation.js';
import { artificialDelay, maybeChaos } from '../utils/delay.js';

const router = Router();

router.use(authMiddleware);
router.use(async (req, res, next) => {
  await artificialDelay();
  maybeChaos();
  next();
});

export const attendanceSchema = z.object({
  employeeId: z.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  status: z.enum(['present', 'absent', 'late', 'half-day']),
  checkIn: z.string().regex(/^\d{2}:\d{2}$/, 'Invalid time format (HH:MM)').optional(),
  checkOut: z.string().regex(/^\d{2}:\d{2}$/, 'Invalid time format (HH:MM)').optional()
});

const querySchema = z.object({
  employeeId: z.coerce.number().int().positive().optional(),
  status: z.enum(['present', 'absent', 'late', 'half-day']).optional(),
  dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  sort: z.enum(['date', 'employeeId', 'status']).default('date'),
  order: z.enum(['asc', 'desc']).default('desc')
});

export function workingHours(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const [ih, im] = checkIn.split(':').map(Number);
  const [oh, om] = checkOut.split(':').map(Number);
  let mins = oh * 60 + om - (ih * 60 + im);
  if (mins < 0) mins += 24 * 60;
  return Math.round((mins / 60) * 10) / 10;
}

router.get('/', validateQuery(querySchema), requireScopedPermission('attendance:view'), async (req, res) => {
  const { employeeId, status, dateFrom, dateTo, page, limit, sort, order } = req.query;
  let records = await readData('attendance');

  if (employeeId) records = records.filter(r => r.employeeId === employeeId);
  // CONCEPT: Applying the ownership scope (row-level security)
  // What it does: When the user only has attendance:view:own, req.ownScope
  // forces their employeeId — even if they try ?employeeId=5, the scope wins.
  // Why we use it: Query params are user-controlled input; a scope from
  // permissions is server-controlled. The scope must override, never merge.
  // In PostgreSQL this is exactly what Row-Level Security policies do.
  if (req.ownScope) records = records.filter(r => r.employeeId === req.ownScope.employeeId);
  if (status) records = records.filter(r => r.status === status);
  if (dateFrom) records = records.filter(r => r.date >= dateFrom);
  if (dateTo) records = records.filter(r => r.date <= dateTo);

  records.sort((a, b) => {
    const aVal = a[sort];
    const bVal = b[sort];
    if (aVal < bVal) return order === 'asc' ? -1 : 1;
    if (aVal > bVal) return order === 'asc' ? 1 : -1;
    return 0;
  });

  const total = records.length;
  const totalPages = Math.ceil(total / limit);
  const start = (page - 1) * limit;
  const data = records.slice(start, start + limit);

  const employees = await readData('employees');
  const enriched = data.map(r => ({
    ...r,
    employeeName: employees.find(e => e.id === r.employeeId)?.name || 'Unknown',
    hours: workingHours(r.checkIn, r.checkOut)
  }));

  res.json({
    success: true,
    data: enriched,
    meta: { page, limit, total, totalPages }
  });
});

router.post('/', validate(attendanceSchema), requirePermission('attendance:edit'), async (req, res) => {
  const records = await readData('attendance');
  const newRecord = { id: getNextId(records), ...req.body };
  records.push(newRecord);
  await writeData('attendance', records);
  res.status(201).json({ success: true, data: newRecord });
});

export default router;