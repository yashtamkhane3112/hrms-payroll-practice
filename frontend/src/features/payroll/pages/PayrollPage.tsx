import { useState } from 'react';
import { usePayrollSummary, usePayslip } from '../hooks/usePayroll';
import { Button } from '@shared/components/Button';
import { Modal } from '@shared/components/Modal';
import { LoadingSpinner } from '@shared/components/LoadingSpinner';
import { getApiErrorMessage } from '@shared/utils/apiError';
import type { Payslip } from '../types';

const inr = (n: number) => '₹' + n.toLocaleString('en-IN');

export function PayrollPage() {
  // November 2026 is the seeded demo month with attendance records.
  const [month, setMonth] = useState('2026-11');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(null);

  const { data, isLoading, isFetching, error, refetch } = usePayrollSummary(month);
  const { data: payslipData, isLoading: payslipLoading } = usePayslip(selectedEmployeeId, month);

  const rows = data?.data ?? [];
  const payslip: Payslip | null = payslipData?.data ?? null;

  if (isLoading) {
    return (
      <div className="page">
        <header className="page-header">
          <h1>Payroll</h1>
          <p className="page-subtitle">Monthly salary calculation</p>
        </header>
        <div className="loading-placeholder">
          <LoadingSpinner size="lg" />
          <p>Calculating payroll…</p>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="page">
        <header className="page-header">
          <h1>Payroll</h1>
          <p className="page-subtitle">Monthly salary calculation</p>
        </header>
        <div className="error-state" role="alert">
          <h2>Failed to load payroll</h2>
          <p>{getApiErrorMessage(error, 'Unknown error')}</p>
          <Button onClick={() => void refetch()}>Retry</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-header">
        <h1>Payroll</h1>
        <p className="page-subtitle">
          Gross salary is prorated by paid days. PF 12% (capped), ESI if gross ≤ ₹21,000,
          PT ₹200, TDS by annual slab — simplified for practice.
        </p>
      </header>

      <div className="toolbar">
        <label htmlFor="payroll-month">Month</label>
        <input
          id="payroll-month"
          type="month"
          className="form-input"
          style={{ width: 'auto' }}
          value={month}
          onChange={e => setMonth(e.target.value || month)}
        />
        <Button size="sm" variant="secondary" onClick={() => void refetch()}>
          Refresh
        </Button>
        {isFetching && <LoadingSpinner size="sm" />}
      </div>

      {rows.length === 0 ? (
        <div className="table-empty">
          <p>No salary structures found. Add one in backend/data/salary_structures.json.</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="employee-table" aria-label="Monthly payroll summary">
            <thead>
              <tr>
                <th scope="col">Employee</th>
                <th scope="col">Department</th>
                <th scope="col">Paid days</th>
                <th scope="col">Gross</th>
                <th scope="col">PF</th>
                <th scope="col">ESI</th>
                <th scope="col">PT</th>
                <th scope="col">TDS</th>
                <th scope="col">Net pay</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.employeeId}>
                  <td>
                    <strong>{row.employeeName}</strong>
                    <div className="rbac-perm-desc">{row.designation}</div>
                  </td>
                  <td>{row.departmentName}</td>
                  <td>{row.paidDays} / {row.workingDays}</td>
                  <td>{inr(row.earnings.gross)}</td>
                  <td>{inr(row.deductions.pf)}</td>
                  <td>{inr(row.deductions.esi)}</td>
                  <td>{inr(row.deductions.pt)}</td>
                  <td>{inr(row.deductions.tds)}</td>
                  <td><strong>{inr(row.netPay)}</strong></td>
                  <td>
                    <Button size="sm" variant="secondary" onClick={() => setSelectedEmployeeId(row.employeeId)}>
                      View payslip
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={selectedEmployeeId != null}
        title={payslip ? `Payslip — ${payslip.month}` : 'Payslip'}
        onClose={() => setSelectedEmployeeId(null)}
      >
        {payslipLoading ? (
          <div className="table-loading">
            <LoadingSpinner size="lg" />
            <p>Loading payslip…</p>
          </div>
        ) : payslip ? (
          <div className="employee-details">
            <dl>
              <dt>Employee</dt>
              <dd>{payslip.employeeName} ({payslip.designation})</dd>
              <dt>Department</dt>
              <dd>{payslip.departmentName}</dd>
              <dt>Paid days</dt>
              <dd>{payslip.paidDays} / {payslip.workingDays}</dd>
              <dt>Basic</dt>
              <dd>{inr(payslip.earnings.basic)}</dd>
              <dt>HRA</dt>
              <dd>{inr(payslip.earnings.hra)}</dd>
              <dt>Conveyance</dt>
              <dd>{inr(payslip.earnings.conveyance)}</dd>
              <dt>Special allowance</dt>
              <dd>{inr(payslip.earnings.specialAllowance)}</dd>
              <dt>Gross pay</dt>
              <dd><strong>{inr(payslip.earnings.gross)}</strong></dd>
              <dt>PF</dt>
              <dd>− {inr(payslip.deductions.pf)}</dd>
              <dt>ESI</dt>
              <dd>− {inr(payslip.deductions.esi)}</dd>
              <dt>Professional tax</dt>
              <dd>− {inr(payslip.deductions.pt)}</dd>
              <dt>TDS</dt>
              <dd>− {inr(payslip.deductions.tds)}</dd>
              <dt>Net pay</dt>
              <dd><strong>{inr(payslip.netPay)}</strong></dd>
            </dl>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
