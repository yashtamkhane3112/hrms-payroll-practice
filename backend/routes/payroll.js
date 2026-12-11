import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { validateQuery } from '../middleware/validation.js';
import { readData } from '../utils/dataStore.js';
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
// Admin/manager only (dashboard:view), same gate as the dashboard stats.
router.get('/summary', validateQuery(monthQuerySchema), requirePermission('dashboard:view'), async (req, res) => {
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
router.get('/payslip/:employeeId', validateQuery(monthQuerySchema), requirePermission('dashboard:view'), async (req, res) => {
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

export default router;
