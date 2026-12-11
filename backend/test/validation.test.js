import test from 'node:test';
import assert from 'node:assert/strict';
import { validate } from '../middleware/validation.js';
import { employeeSchema } from '../routes/employees.js';
import { departmentSchema } from '../routes/departments.js';
import { leaveSchema } from '../routes/leaves.js';
import { attendanceSchema, workingHours } from '../routes/attendance.js';
import { createUserSchema } from '../routes/rbac.js';

function mockResponse() {
  const res = { statusCode: 200, body: null };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (payload) => {
    res.body = payload;
    return res;
  };
  return res;
}

// validate() is synchronous: it either calls next() or writes a 400 response.
function runValidate(schema, body) {
  const res = mockResponse();
  let nextCalled = false;
  validate(schema)({ body }, res, () => {
    nextCalled = true;
  });
  return { nextCalled, res };
}

const validEmployee = {
  name: 'Asha Rao',
  email: 'asha@example.com',
  phone: '9990001111',
  departmentId: 1,
  designation: 'Frontend Dev',
  joiningDate: '2023-01-15',
  status: 'active',
  skills: ['React']
};

test('employee schema accepts a complete payload', () => {
  const { nextCalled, res } = runValidate(employeeSchema, validEmployee);
  assert.equal(nextCalled, true);
  assert.equal(res.statusCode, 200);
});

test('employee schema rejects a bad email with a field-level message', () => {
  const { nextCalled, res } = runValidate(employeeSchema, { ...validEmployee, email: 'not-an-email' });
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  assert.match(res.body.error.fields.email, /email/i);
});

test('employee schema rejects a missing department foreign key', () => {
  const { departmentId: _departmentId, ...withoutDepartment } = validEmployee;
  const { res } = runValidate(employeeSchema, withoutDepartment);
  assert.equal(res.statusCode, 400);
  assert.ok(res.body.error.fields.departmentId);
});

test('department schema enforces the minimum name length', () => {
  const { res } = runValidate(departmentSchema, { name: 'A' });
  assert.equal(res.statusCode, 400);
  assert.match(res.body.error.fields.name, /at least 2/i);
});

test('leave schema rejects an end date before the start date', () => {
  const { res } = runValidate(leaveSchema, {
    employeeId: 1,
    type: 'Casual',
    startDate: '2026-12-10',
    endDate: '2026-12-01',
    reason: 'Family function'
  });
  assert.equal(res.statusCode, 400);
  assert.match(res.body.error.fields.endDate, /on or after/i);
});

test('attendance schema rejects unknown statuses and bad times', () => {
  const badStatus = runValidate(attendanceSchema, {
    employeeId: 1,
    date: '2026-12-09',
    status: 'working-from-home'
  });
  assert.equal(badStatus.res.statusCode, 400);

  const badTime = runValidate(attendanceSchema, {
    employeeId: 1,
    date: '2026-12-09',
    status: 'present',
    checkIn: '9am'
  });
  assert.equal(badTime.res.statusCode, 400);
  assert.ok(badTime.res.body.error.fields.checkIn);
});

test('attendance schema accepts a valid record', () => {
  const { nextCalled } = runValidate(attendanceSchema, {
    employeeId: 1,
    date: '2026-12-09',
    status: 'present',
    checkIn: '09:00',
    checkOut: '17:30'
  });
  assert.equal(nextCalled, true);
});

test('create user schema accepts a complete payload with login credentials', () => {
  const { nextCalled, res } = runValidate(createUserSchema, {
    name: 'Yash Login',
    email: 'yash@gmail.com',
    password: 'secret123',
    employeeId: 9,
    roleIds: [2]
  });
  assert.equal(nextCalled, true);
  assert.equal(res.statusCode, 200);
});

test('create user schema rejects a short password', () => {
  const { res } = runValidate(createUserSchema, {
    name: 'Yash Login',
    email: 'yash@gmail.com',
    password: '123'
  });
  assert.equal(res.statusCode, 400);
  assert.ok(res.body.error.fields.password);
});

test('create user schema rejects a missing or invalid login email', () => {
  const { res } = runValidate(createUserSchema, {
    name: 'Yash Login',
    email: 'not-an-email',
    password: 'secret123'
  });
  assert.equal(res.statusCode, 400);
  assert.ok(res.body.error.fields.email);
});

test('workingHours computes decimal hours and handles missing punches', () => {
  // Hours are rounded to one decimal (payroll-friendly display value).
  assert.equal(workingHours('09:00', '17:30'), 8.5);
  assert.equal(workingHours('09:15', '17:00'), 7.8);
  assert.equal(workingHours('22:00', '06:00'), 8);
  assert.equal(workingHours('', '17:00'), 0);
  assert.equal(workingHours('09:00', null), 0);
});
