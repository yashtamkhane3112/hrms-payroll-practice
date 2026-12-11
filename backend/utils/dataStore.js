import fs from 'fs/promises';
import path from 'path';
import { hashPassword } from './passwords.js';

const DATA_DIR = path.resolve('data');

async function readFile(filename) {
  const filePath = path.join(DATA_DIR, filename);
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(content);
  } catch {
    return [];
  }
}

async function writeFile(filename, data) {
  const filePath = path.join(DATA_DIR, filename);
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

export async function readData(resource) {
  return readFile(`${resource}.json`);
}

export async function writeData(resource, data) {
  return writeFile(`${resource}.json`, data);
}

export function getNextId(items) {
  return items.length > 0 ? Math.max(...items.map(i => i.id)) + 1 : 1;
}

const SEED = {
  departments: [
    { id: 1, name: 'Engineering' },
    { id: 2, name: 'Sales' },
    { id: 3, name: 'HR' }
  ],
  employees: [
    { id: 1, name: "Asha Rao", email: "asha@example.com", phone: "9990001111", departmentId: 1, designation: "Frontend Dev", joiningDate: "2023-01-15", status: "active", skills: ["React", "CSS"] },
    { id: 2, name: "Ravi Kumar", email: "ravi@example.com", phone: "9990002222", departmentId: 2, designation: "Sales Exec", joiningDate: "2022-06-01", status: "active", skills: ["CRM"] },
    { id: 3, name: "Neha Shah", email: "neha@example.com", phone: "9990003333", departmentId: 1, designation: "Backend Dev", joiningDate: "2024-02-20", status: "inactive", skills: ["Node", "SQL"] },
    { id: 4, name: "Kabir Singh", email: "kabir@example.com", phone: "9990004444", departmentId: 3, designation: "Recruiter", joiningDate: "2023-11-11", status: "active", skills: ["Hiring"] },
    { id: 5, name: "Zoya Khan", email: "zoya@example.com", phone: "9990005555", departmentId: 1, designation: "QA Engineer", joiningDate: "2025-03-05", status: "active", skills: ["Testing"] },
    { id: 6, name: "Manish Verma", email: "manish@example.com", phone: "9990006666", departmentId: 2, designation: "Manager", joiningDate: "2021-09-09", status: "inactive", skills: ["Leadership"] },
    { id: 7, name: "Priya Nair", email: "priya@example.com", phone: "9990007777", departmentId: 3, designation: "HR Manager", joiningDate: "2020-05-01", status: "active", skills: ["Policy"] },
    { id: 8, name: "Dev Patel", email: "dev@example.com", phone: "9990008888", departmentId: 1, designation: "DevOps", joiningDate: "2024-08-18", status: "active", skills: ["AWS"] }
  ],
  attendance: [
    { id: 1, employeeId: 1, date: "2026-11-30", status: "present", checkIn: "09:00", checkOut: "17:30" },
    { id: 2, employeeId: 2, date: "2026-11-30", status: "late", checkIn: "09:45", checkOut: "18:00" },
    { id: 3, employeeId: 3, date: "2026-11-30", status: "absent", checkIn: "", checkOut: "" },
    { id: 4, employeeId: 4, date: "2026-11-30", status: "half-day", checkIn: "09:00", checkOut: "13:00" }
  ],
  leaves: [
    { id: 1, employeeId: 2, type: "Casual", startDate: "2026-12-01", endDate: "2026-12-02", reason: "Personal", status: "pending" },
    { id: 2, employeeId: 5, type: "Sick", startDate: "2026-11-28", endDate: "2026-11-28", reason: "Fever", status: "approved" },
    { id: 3, employeeId: 6, type: "Earned", startDate: "2026-12-10", endDate: "2026-12-14", reason: "Travel", status: "rejected" }
  ],
  // CONCEPT: Seeding normalized RBAC tables
  // users.json now holds identity only (role/permissions were extracted by
  // scripts/migrate-rbac.js). The seed below regenerates the four RBAC tables
  // from a COMPACT spec: roles, permission keys, and a per-role grant list.
  // resetAllData() expands it into the same shape the migration produced, so
  // a reset keeps the normalized schema instead of restoring the old
  // denormalized users.
  rbac: {
    roles: [
      { id: 1, name: 'admin', description: 'Full administrative access to all HRMS resources' },
      { id: 2, name: 'employee', description: 'Self-service access: own profile, own leave, own attendance' },
      { id: 3, name: 'manager', description: 'Team-facing access: view employees, manage leave approvals, view attendance' }
    ],
    permissionKeys: [
      'attendance:edit', 'attendance:view', 'attendance:view:own',
      'dashboard:view',
      'department:create', 'department:delete', 'department:edit', 'department:view',
      'employee:create', 'employee:delete', 'employee:edit', 'employee:view', 'employee:view:own',
      'leave:apply', 'leave:approve', 'leave:reject', 'leave:view', 'leave:view:own',
      'payroll:process', 'payroll:view', 'payroll:view:own',
      'profile:edit', 'report:export', 'settings:view', 'user:manage'
    ],
    grants: {
      admin: [
        'employee:view', 'employee:create', 'employee:edit', 'employee:delete',
        'department:view', 'department:create', 'department:edit', 'department:delete',
        'leave:view', 'leave:approve', 'leave:reject',
        'attendance:view', 'attendance:edit',
        'dashboard:view', 'user:manage', 'settings:view', 'payroll:view', 'payroll:process'
      ],
      employee: [
        'employee:view:own', 'leave:view:own', 'leave:apply',
        'attendance:view:own', 'profile:edit', 'payroll:view:own'
      ],
      manager: [
        'employee:view', 'employee:edit',
        'department:view',
        'leave:view', 'leave:approve', 'leave:reject',
        'attendance:view', 'dashboard:view', 'payroll:view'
      ]
    }
  },
  users: [
    // employeeId links a login account to its employee record so
    // ":own" permissions (employee:view:own etc.) can resolve ownership.
    // Nullable: admin/manager accounts don't map to an employee record.
    { id: 1, email: "admin@hrms.local", passwordHash: hashPassword("admin123"), name: "Admin User", employeeId: null },
    { id: 2, email: "manager@hrms.local", passwordHash: hashPassword("manager123"), name: "GORE SIR", employeeId: null },
    { id: 3, email: "employee@hrms.local", passwordHash: hashPassword("employee123"), name: "Employee User", employeeId: 1 }
  ]
};

export async function resetAllData() {
  await writeFile('departments.json', SEED.departments);
  await writeFile('employees.json', SEED.employees);
  await writeFile('attendance.json', SEED.attendance);
  await writeFile('leaves.json', SEED.leaves);
  await writeFile('users.json', SEED.users);
  await writeFile('roles.json', SEED.rbac.roles);
  await writeFile('permissions.json', SEED.rbac.permissionKeys.map((key, i) => ({
    id: i + 1,
    key,
    description: key
  })));
  await writeFile('user_roles.json', SEED.users.flatMap((u, i) => {
    // Seed role assignment order matching SEED.users order below:
    // [admin, manager, employee] (admin@, manager@, employee@).
    const roleName = ['admin', 'manager', 'employee'][i];
    const roleId = SEED.rbac.roles.find(r => r.name === roleName)?.id;
    return roleId ? [{ userId: u.id, roleId }] : [];
  }));
  await writeFile('role_permissions.json', Object.entries(SEED.rbac.grants).flatMap(([roleName, keys]) => {
    const roleId = SEED.rbac.roles.find(r => r.name === roleName)?.id;
    if (!roleId) return [];
    return keys.map(key => {
      const permissionId = SEED.rbac.permissionKeys.indexOf(key) + 1;
      return { roleId, permissionId };
    });
  }));
  console.log('All data reset to seed values');
}