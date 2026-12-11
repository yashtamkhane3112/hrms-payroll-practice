import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { validate, validateQuery } from '../middleware/validation.js';
import { readData, writeData, getNextId } from '../utils/dataStore.js';
import { artificialDelay, maybeChaos } from '../utils/delay.js';
import { computePayslip } from '../utils/payroll.js';

const router = Router();

router.use(authMiddleware);
router.use(async (req, res, next) => {
  await artificialDelay();
  maybeChaos();
  next();
});

const monthQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, 'month must be YYYY-MM').default('2026-11')
});

const salaryStructureSchema = z.object({
  basic: z.number().min(0),
  hra: z.number().min(0),
  conveyance: z.number().min(0),
  specialAllowance: z.number().min(0)
});

async function loadPayrollInputs(month) {
  const [employees, departments, structures, attendance] = await Promise.all([
    readData('employees'),
    readData('departments'),
    readData('salary_structures'),
    readData('attendance')
  ]);
  const deptName = (id) => departments.find(d => d.id === id)?.name ?? 'Unknown';
  const structureByEmployee = new Map(structures.map(s => [s.employeeId, s]));
  const monthAttendance = attendance.filter(a => a.date.startsWith(month));
  return { employees, deptName, structureByEmployee, monthAttendance };
}

// Monthly payroll for every employee who has a salary structure.
// Gated by the payroll:view permission (admin + manager in the seed).
router.get('/summary', validateQuery(monthQuerySchema), requirePermission('payroll:view'), async (req, res) => {
  const { month } = req.query;
  const { employees, deptName, structureByEmployee, monthAttendance } = await loadPayrollInputs(month);

  const data = employees
    .filter(emp => structureByEmployee.has(emp.id))
    .map(emp => {
      const payslip = computePayslip({
        employee: emp,
        structure: structureByEmployee.get(emp.id),
        attendance: monthAttendance.filter(a => a.employeeId === emp.id),
        month
      });
      return { ...payslip, departmentName: deptName(emp.departmentId) };
    });

  res.json({ success: true, data });
});

// Payslip detail for one employee.
router.get('/payslip/:employeeId', validateQuery(monthQuerySchema), requirePermission('payroll:view'), async (req, res) => {
  const { month } = req.query;
  const employeeId = Number(req.params.employeeId);
  const { employees, deptName, structureByEmployee, monthAttendance } = await loadPayrollInputs(month);

  const employee = employees.find(e => e.id === employeeId);
  if (!employee) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Employee not found' },
      statusCode: 404
    });
  }
  const structure = structureByEmployee.get(employeeId);
  if (!structure) {
    return res.status(404).json({
      success: false,
      error: { code: 'NO_SALARY_STRUCTURE', message: 'No salary structure set for this employee' },
      statusCode: 404
    });
  }

  const payslip = computePayslip({
    employee,
    structure,
    attendance: monthAttendance.filter(a => a.employeeId === employeeId),
    month
  });

  res.json({ success: true, data: { ...payslip, departmentName: deptName(employee.departmentId) } });
});

// Employee's own payslip. Requires payroll:view:own (or full payroll:view);
// the employee record comes from the login account's employeeId link, never
// from a query param, so an employee can only ever fetch their own payslip.
router.get('/my-payslip', validateQuery(monthQuerySchema), async (req, res) => {
  const perms = req.user.permissions || [];
  const allowed = perms.includes('payroll:view:own') || perms.includes('payroll:view') ||
    perms.includes('payroll:*') || perms.includes('*');
  if (!allowed) {
    return res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'Permission required: payroll:view:own' },
      statusCode: 403
    });
  }
  const { month } = req.query;
  const users = await readData('users');
  const me = users.find(u => u.id === req.user.sub);
  if (!me || me.employeeId == null) {
    return res.status(403).json({
      success: false,
      error: { code: 'NO_OWNED_RECORD', message: 'Account is not linked to an employee record' },
      statusCode: 403
    });
  }
  const { employees, deptName, structureByEmployee, monthAttendance } = await loadPayrollInputs(month);
  const employee = employees.find(e => e.id === me.employeeId);
  const structure = structureByEmployee.get(me.employeeId);
  if (!employee || !structure) {
    return res.status(404).json({
      success: false,
      error: { code: 'NO_SALARY_STRUCTURE', message: 'No salary structure set for your employee record' },
      statusCode: 404
    });
  }
  const payslip = computePayslip({
    employee,
    structure,
    attendance: monthAttendance.filter(a => a.employeeId === me.employeeId),
    month
  });
  res.json({ success: true, data: { ...payslip, departmentName: deptName(employee.departmentId) } });
});

// Salary structure for one employee (used to prefill the edit form).
router.get('/structures/:employeeId', requirePermission('payroll:view'), async (req, res) => {
  const employeeId = Number(req.params.employeeId);
  const [employees, structures] = await Promise.all([readData('employees'), readData('salary_structures')]);
  if (!employees.some(e => e.id === employeeId)) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Employee not found' },
      statusCode: 404
    });
  }
  const structure = structures.find(s => s.employeeId === employeeId);
  if (!structure) {
    return res.status(404).json({
      success: false,
      error: { code: 'NO_SALARY_STRUCTURE', message: 'No salary structure set for this employee' },
      statusCode: 404
    });
  }
  res.json({ success: true, data: structure });
});

// Create or update a salary structure. payroll:process only (admin in seed).
router.put('/structures/:employeeId', validate(salaryStructureSchema), requirePermission('payroll:process'), async (req, res) => {
  const employeeId = Number(req.params.employeeId);
  const [employees, structures] = await Promise.all([readData('employees'), readData('salary_structures')]);
  if (!employees.some(e => e.id === employeeId)) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Employee not found' },
      statusCode: 404
    });
  }
  const body = {
    basic: req.body.basic,
    hra: req.body.hra,
    conveyance: req.body.conveyance,
    specialAllowance: req.body.specialAllowance
  };
  const existingIdx = structures.findIndex(s => s.employeeId === employeeId);
  let saved;
  if (existingIdx >= 0) {
    saved = { ...structures[existingIdx], ...body };
    structures[existingIdx] = saved;
  } else {
    saved = { id: getNextId(structures), employeeId, ...body };
    structures.push(saved);
  }
  await writeData('salary_structures', structures);
  console.log(`[audit] salary structure updated for employee #${employeeId} by user #${req.user.sub}`);
  res.json({ success: true, data: saved });
});

export default router;
