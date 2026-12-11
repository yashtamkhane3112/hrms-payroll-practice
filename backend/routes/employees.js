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

export const employeeSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
  // CONCEPT: Foreign Key Validation
  // What it does: departmentId must be a positive integer.
  // Why we use it: Employees reference departments by ID, not by name.
  // Shape validation happens here; existence is checked in the route handlers
  // below (it needs a file read, which Zod can't do).
  departmentId: z.number({ message: 'Department is required' }).int().positive('Department is required'),
  designation: z.string().min(1, 'Designation is required'),
  joiningDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  status: z.enum(['active', 'inactive']).default('active'),
  skills: z.array(z.string()).default([])
});

// CONCEPT: Existence Check Helper (foreign key validation, part 2)
// What it does: Verifies a departmentId points to a real department.
// Why we use it: Zod validated the SHAPE (a positive integer) but not that the
// referenced department EXISTS. Sending departmentId 99 would pass shape
// validation but leave a dangling reference.
//
// PRODUCTION vs JSON FILES:
// In PostgreSQL a FOREIGN KEY constraint does this automatically at write time.
// With JSON files we check manually in every handler that accepts a departmentId.
async function departmentExists(id) {
  const departments = await readData('departments');
  return departments.some(d => d.id === id);
}

const querySchema = z.object({
  q: z.string().optional(),
  // CONCEPT: z.coerce for Query Params
  // What it does: Converts the string "2" (query strings are always strings)
  // into the number 2 before validating.
  // Why we use it: Everything in req.query is a string. Without coercion,
  // z.number() would reject "2" even though it's a valid ID.
  departmentId: z.coerce.number().int().positive().optional(),
  status: z.enum(['active', 'inactive']).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  sort: z.enum(['name', 'email', 'departmentId', 'designation', 'joiningDate', 'status']).default('name'),
  order: z.enum(['asc', 'desc']).default('asc')
});

router.get('/', validateQuery(querySchema), requireScopedPermission('employee:view'), async (req, res) => {
  const { q, departmentId, status, page, limit, sort, order } = req.query;
  let employees = await readData('employees');

  // Ownership scope wins over query params (same rule as attendance/leaves):
  // an employee with only view:own always sees exactly one row — their own.
  if (req.ownScope) employees = employees.filter(e => e.id === req.ownScope.employeeId);

  if (q) {
    const query = q.toLowerCase();
    employees = employees.filter(e =>
      e.name.toLowerCase().includes(query) ||
      e.email.toLowerCase().includes(query)
    );
  }
  // Filter by department ID (was: by department name). ID-based filtering
  // stays correct even after a department is renamed.
  if (departmentId !== undefined) {
    employees = employees.filter(e => e.departmentId === departmentId);
  }
  if (status) {
    employees = employees.filter(e => e.status === status);
  }

  employees.sort((a, b) => {
    const aVal = a[sort];
    const bVal = b[sort];
    if (aVal < bVal) return order === 'asc' ? -1 : 1;
    if (aVal > bVal) return order === 'asc' ? 1 : -1;
    return 0;
  });

  const total = employees.length;
  const totalPages = Math.ceil(total / limit);
  const start = (page - 1) * limit;
  const data = employees.slice(start, start + limit);

  res.json({
    success: true,
    data,
    meta: { page, limit, total, totalPages }
  });
});

router.get('/:id', requireScopedPermission('employee:view'), async (req, res) => {
  const employees = await readData('employees');
  const employee = employees.find(e => e.id === Number(req.params.id));

  if (!employee) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Employee not found' },
      statusCode: 404
    });
  }

  // view:own callers may only fetch their own record — asking for another
  // employee's id with only view:own is an IDOR attempt, and we return the
  // same 404 shape as "doesn't exist" rather than confirming it exists
  // (don't leak existence of records you can't see).
  if (req.ownScope && employee.id !== req.ownScope.employeeId) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Employee not found' },
      statusCode: 404
    });
  }

  res.json({ success: true, data: employee });
});

router.post('/', validate(employeeSchema), requirePermission('employee:create'), async (req, res) => {
  if (!(await departmentExists(req.body.departmentId))) {
    return res.status(400).json({
      success: false,
      error: { code: 'UNKNOWN_DEPARTMENT', message: 'Department does not exist' },
      statusCode: 400
    });
  }
  const employees = await readData('employees');
  const newEmployee = { id: getNextId(employees), ...req.body };
  employees.push(newEmployee);
  await writeData('employees', employees);
  res.status(201).json({ success: true, data: newEmployee });
});

router.patch('/:id', validate(employeeSchema.partial()), requirePermission('employee:edit'), async (req, res) => {
  const employees = await readData('employees');
  const index = employees.findIndex(e => e.id === Number(req.params.id));

  if (index === -1) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Employee not found' },
      statusCode: 404
    });
  }

  // Existence check only when the request actually changes the department
  // (PATCH is partial — a rename-only request won't carry departmentId).
  if (req.body.departmentId !== undefined && !(await departmentExists(req.body.departmentId))) {
    return res.status(400).json({
      success: false,
      error: { code: 'UNKNOWN_DEPARTMENT', message: 'Department does not exist' },
      statusCode: 400
    });
  }

  employees[index] = { ...employees[index], ...req.body, id: employees[index].id };
  await writeData('employees', employees);
  res.json({ success: true, data: employees[index] });
});

router.delete('/:id', requirePermission('employee:delete'), async (req, res) => {
  const employees = await readData('employees');
  const filtered = employees.filter(e => e.id !== Number(req.params.id));

  if (filtered.length === employees.length) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Employee not found' },
      statusCode: 404
    });
  }

  await writeData('employees', filtered);

  const attendance = await readData('attendance');
  await writeData('attendance', attendance.filter(a => a.employeeId !== Number(req.params.id)));

  const leaves = await readData('leaves');
  await writeData('leaves', leaves.filter(l => l.employeeId !== Number(req.params.id)));

  res.json({ success: true, data: { message: 'Employee deleted successfully' } });
});

export default router;