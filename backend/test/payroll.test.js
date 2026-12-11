import test from 'node:test';
import assert from 'node:assert/strict';
import { workingDaysInMonth, paidDaysFor, computePayslip } from '../utils/payroll.js';

const employee = {
  id: 1,
  name: 'Asha Rao',
  email: 'asha@example.com',
  designation: 'Frontend Dev',
  departmentId: 1
};

const structure = { basic: 45000, hra: 18000, conveyance: 3000, specialAllowance: 10000 };

function presentDays(count) {
  return Array.from({ length: count }, () => ({ status: 'present' }));
}

test('working days in Nov 2026 (Mon-Fri) is 21', () => {
  assert.equal(workingDaysInMonth('2026-11'), 21);
});

test('paidDaysFor counts present/late as 1 and half-day as 0.5', () => {
  const paid = paidDaysFor([
    { status: 'present' },
    { status: 'late' },
    { status: 'half-day' },
    { status: 'absent' }
  ]);
  assert.equal(paid, 2.5);
});

test('full month payslip: gross, capped PF, PT and TDS', () => {
  // 21 weekdays in Nov 2026, all present.
  const slip = computePayslip({ employee, structure, attendance: presentDays(21), month: '2026-11' });
  assert.equal(slip.earnings.gross, 76000);
  assert.equal(slip.deductions.pf, 1800); // 12% of 15,000 cap
  assert.equal(slip.deductions.esi, 0); // gross above ESI limit
  assert.equal(slip.deductions.pt, 200);
  assert.equal(slip.deductions.tds, 3900); // 46,800 annual / 12
  assert.equal(slip.netPay, 70100);
});

test('half month of paid days prorates earnings', () => {
  const slip = computePayslip({ employee, structure, attendance: presentDays(10), month: '2026-11' });
  // 10 of 21 days is not exactly half, so check prorating on gross:
  assert.equal(slip.paidDays, 10);
  assert.ok(slip.earnings.gross < 76000 && slip.earnings.gross > 0);
  assert.equal(slip.netPay, slip.earnings.gross - slip.deductions.totalDeductions);
});

test('small salary gets ESI and no TDS', () => {
  const small = { basic: 10000, hra: 4000, conveyance: 0, specialAllowance: 0 };
  const slip = computePayslip({ employee, structure: small, attendance: presentDays(21), month: '2026-11' });
  assert.equal(slip.earnings.gross, 14000);
  assert.equal(slip.deductions.pf, 1200);
  assert.equal(slip.deductions.esi, 105); // 0.75% of 14,000
  assert.equal(slip.deductions.tds, 0);
  assert.equal(slip.netPay, 12495);
});
