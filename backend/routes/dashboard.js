import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { readData } from '../utils/dataStore.js';
import { artificialDelay, maybeChaos } from '../utils/delay.js';

const router = Router();

router.use(authMiddleware);
router.use(async (req, res, next) => {
  await artificialDelay();
  maybeChaos();
  next();
});

router.get('/stats', requirePermission('dashboard:view'), async (req, res) => {
  const employees = await readData('employees');
  const departments = await readData('departments');
  const attendance = await readData('attendance');
  const leaves = await readData('leaves');

  const today = new Date().toISOString().split('T')[0];
  const todayAttendance = attendance.filter(a => a.date === today);
  const presentToday = todayAttendance.filter(a => a.status === 'present' || a.status === 'late').length;
  const onLeave = leaves.filter(l => l.status === 'approved').length;
  const recent = [...employees].sort((a, b) => b.id - a.id).slice(0, 5);

  res.json({
    success: true,
    data: {
      totalEmployees: employees.length,
      activeEmployees: employees.filter(e => e.status === 'active').length,
      onLeave,
      departments: departments.length,
      presentToday,
      recent: recent.map(e => ({
        id: e.id,
        name: e.name,
        department: departments.find(d => d.id === e.departmentId)?.name ?? ''
      }))
    }
  });
});

export default router;