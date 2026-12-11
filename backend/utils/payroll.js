const round = (n) => Math.round(n);

export function workingDaysInMonth(month) {
  const [year, monthIdx] = month.split('-').map(Number);
  const daysInMonth = new Date(year, monthIdx, 0).getDate();
  let count = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const dow = new Date(year, monthIdx - 1, day).getDay();
    if (dow >= 1 && dow <= 5) count++;
  }
  return count;
}

export function paidDaysFor(records) {
  return records.reduce((sum, r) => {
    if (r.status === 'present' || r.status === 'late') return sum + 1;
    if (r.status === 'half-day') return sum + 0.5;
    return sum;
  }, 0);
}

// Simplified practice payroll (not statutory exact):
// - PF: 12% of (basic pay for paid days), wage capped at 15,000
// - ESI: 0.75% of gross when gross <= 21,000
// - PT: flat 200 when gross >= 10,000
// - TDS: quick annual slab calculation, divided by 12
export function computePayslip({ employee, structure, attendance, month }) {
  const workingDays = workingDaysInMonth(month);
  const paidDays = paidDaysFor(attendance);
  const ratio = workingDays > 0 ? paidDays / workingDays : 0;

  const basic = round(structure.basic * ratio);
  const hra = round(structure.hra * ratio);
  const conveyance = round(structure.conveyance * ratio);
  const specialAllowance = round(structure.specialAllowance * ratio);
  const gross = basic + hra + conveyance + specialAllowance;

  const pf = round(Math.min(basic, 15000) * 0.12);
  const esi = gross > 0 && gross <= 21000 ? round(gross * 0.0075) : 0;
  const pt = gross >= 10000 ? 200 : 0;

  const annual = gross * 12;
  let annualTax = 0;
  if (annual > 1200000) annualTax = 90000 + (annual - 1200000) * 0.2;
  else if (annual > 900000) annualTax = 45000 + (annual - 900000) * 0.15;
  else if (annual > 600000) annualTax = 15000 + (annual - 600000) * 0.1;
  else if (annual > 300000) annualTax = (annual - 300000) * 0.05;
  const tds = round(annualTax / 12);

  const totalDeductions = pf + esi + pt + tds;

  return {
    employeeId: employee.id,
    employeeName: employee.name,
    email: employee.email,
    designation: employee.designation,
    departmentId: employee.departmentId,
    month,
    workingDays,
    paidDays,
    earnings: { basic, hra, conveyance, specialAllowance, gross },
    deductions: { pf, esi, pt, tds, totalDeductions },
    netPay: gross - totalDeductions,
  };
}
