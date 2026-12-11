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

export const leaveSchema = z.object({
  employeeId: z.number().int().positive(),
  type: z.enum(['Casual', 'Sick', 'Earned']),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  reason: z.string().min(5, 'Reason must be at least 5 characters')
}).refine(data => data.endDate >= data.startDate, {
  message: 'End date must be on or after start date',
  path: ['endDate']
});

const statusSchema = z.object({
  status: z.enum(['approved', 'rejected'])
});

const querySchema = z.object({
  employeeId: z.coerce.number().int().positive().optional(),
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
  type: z.enum(['Casual', 'Sick', 'Earned']).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  sort: z.enum(['startDate', 'employeeId', 'type', 'status']).default('startDate'),
  order: z.enum(['asc', 'desc']).default('desc')
});

router.get('/', validateQuery(querySchema), requireScopedPermission('leave:view'), async (req, res) => {
  const { employeeId, status, type, page, limit, sort, order } = req.query;
  let leaves = await readData('leaves');

  if (employeeId) leaves = leaves.filter(l => l.employeeId === employeeId);
  // Ownership scope wins over query params (see attendance.js explanation).
  if (req.ownScope) leaves = leaves.filter(l => l.employeeId === req.ownScope.employeeId);
  if (status) leaves = leaves.filter(l => l.status === status);
  if (type) leaves = leaves.filter(l => l.type === type);

  leaves.sort((a, b) => {
    const aVal = a[sort];
    const bVal = b[sort];
    if (aVal < bVal) return order === 'asc' ? -1 : 1;
    if (aVal > bVal) return order === 'asc' ? 1 : -1;
    return 0;
  });

  const total = leaves.length;
  const totalPages = Math.ceil(total / limit);
  const start = (page - 1) * limit;
  const data = leaves.slice(start, start + limit);

  const employees = await readData('employees');
  const enriched = data.map(l => ({
    ...l,
    employeeName: employees.find(e => e.id === l.employeeId)?.name || 'Unknown'
  }));

  res.json({
    success: true,
    data: enriched,
    meta: { page, limit, total, totalPages }
  });
});

router.post('/', validate(leaveSchema), requirePermission('leave:apply'), async (req, res) => {
  const leaves = await readData('leaves');
  // CONCEPT: Forged identity on write endpoints
  // What it does: If the calling account is linked to an employee record
  // (users.employeeId), the leave being applied for MUST be for that record.
  // Why we use it: Otherwise the request body could say employeeId: 5 and the
  // employee would be filing leave for a colleague (an IDOR-style bug).
  // Admin accounts have no employeeId link, so they are exempt — matching
  // how the whole ownership system resolves "own" via this single link.
  const users = await readData('users');
  const caller = users.find(u => u.id === req.user.sub);
  if (caller?.employeeId != null && req.body.employeeId !== caller.employeeId) {
    return res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'You can only apply for leave for yourself' },
      statusCode: 403
    });
  }
  const newLeave = { id: getNextId(leaves), ...req.body, status: 'pending' };
  leaves.push(newLeave);
  await writeData('leaves', leaves);
  res.status(201).json({ success: true, data: newLeave });
});

router.patch('/:id', validate(statusSchema), requirePermission('leave:approve'), async (req, res) => {
  const leaves = await readData('leaves');
  const index = leaves.findIndex(l => l.id === Number(req.params.id));

  if (index === -1) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Leave request not found' },
      statusCode: 404
    });
  }

  leaves[index] = { ...leaves[index], status: req.body.status };
  await writeData('leaves', leaves);
  res.json({ success: true, data: leaves[index] });
});

export default router;