import { useState, useEffect } from 'react';
import { usePayrollSummary, usePayslip, useMyPayslip, useSalaryStructure, useUpdateSalaryStructure } from '../hooks/usePayroll';
import { Can } from '@features/auth/components/Can';
import { useAuth } from '@features/auth/hooks/useAuth';
import { Button } from '@shared/components/Button';
import { Modal } from '@shared/components/Modal';
import { LoadingSpinner } from '@shared/components/LoadingSpinner';
import { getApiErrorMessage } from '@shared/utils/apiError';
import type { Payslip } from '../types';

const inr = (n: number) => '₹' + n.toLocaleString('en-IN');

function PayslipDetails({ payslip }: { payslip: Payslip }) {
  return (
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
  );
}

export function PayrollPage() {
  // November 2026 is the seeded demo month with attendance records.
  const [month, setMonth] = useState('2026-11');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(null);

  const { user } = useAuth();
  const permissions = user?.permissions ?? [];
  const canViewAll = permissions.includes('payroll:view') || permissions.includes('payroll:*') || permissions.includes('*');
  const ownMode = !canViewAll && permissions.includes('payroll:view:own');

  const { data, isLoading, isFetching, error, refetch } = usePayrollSummary(month, canViewAll);
  const { data: payslipData, isLoading: payslipLoading } = usePayslip(selectedEmployeeId, month);
  const { data: myPayslipData, isLoading: myLoading, error: myError, refetch: refetchMy } = useMyPayslip(month, ownMode);

  const [editingEmployeeId, setEditingEmployeeId] = useState<number | null>(null);
  const [salaryForm, setSalaryForm] = useState({ basic: '', hra: '', conveyance: '', specialAllowance: '' });
  const updateSalary = useUpdateSalaryStructure();
  const { data: structureData } = useSalaryStructure(editingEmployeeId);

  useEffect(() => {
    const s = structureData?.data;
    if (s && editingEmployeeId != null) {
      setSalaryForm({
        basic: String(s.basic),
        hra: String(s.hra),
        conveyance: String(s.conveyance),
        specialAllowance: String(s.specialAllowance),
      });
    }
  }, [structureData, editingEmployeeId]);

  const rows = data?.data ?? [];
  const payslip: Payslip | null = payslipData?.data ?? null;
  const myPayslip: Payslip | null = myPayslipData?.data ?? null;

  const totals = rows.reduce(
    (acc, row) => ({
      gross: acc.gross + row.earnings.gross,
      pf: acc.pf + row.deductions.pf,
      esi: acc.esi + row.deductions.esi,
      pt: acc.pt + row.deductions.pt,
      tds: acc.tds + row.deductions.tds,
      net: acc.net + row.netPay,
    }),
    { gross: 0, pf: 0, esi: 0, pt: 0, tds: 0, net: 0 }
  );

  if (canViewAll && isLoading) {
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

  if (canViewAll && error && !data) {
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
          {ownMode
            ? 'Your payslip for the selected month.'
            : 'Gross salary is prorated by paid days. PF 12% (capped), ESI if gross ≤ ₹21,000, PT ₹200, TDS by annual slab — simplified for practice.'}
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
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            if (canViewAll) void refetch();
            else void refetchMy();
          }}
        >
          Refresh
        </Button>
        {isFetching && <LoadingSpinner size="sm" />}
      </div>

      {ownMode ? (
        <div className="table-container">
          <div className="payroll-own-card">
            {myLoading ? (
              <div className="table-loading">
                <LoadingSpinner size="lg" />
                <p>Loading your payslip…</p>
              </div>
            ) : myError ? (
              <div className="error-state" role="alert">
                <h2>Failed to load your payslip</h2>
                <p>{getApiErrorMessage(myError, 'Unknown error')}</p>
                <Button onClick={() => void refetchMy()}>Retry</Button>
              </div>
            ) : myPayslip ? (
              <>
                <h2 style={{ marginBottom: 'var(--space-4)' }}>Your payslip — {myPayslip.month}</h2>
                <PayslipDetails payslip={myPayslip} />
                <div className="form-actions">
                  <Button type="button" variant="secondary" onClick={() => window.print()}>
                    Print payslip
                  </Button>
                </div>
              </>
            ) : (
              <p>No payslip for this month.</p>
            )}
          </div>
        </div>
      ) : !canViewAll ? (
        <div className="error-state" role="alert">
          <h2>No payroll access</h2>
          <p>You don't have permission to view payroll.</p>
        </div>
      ) : rows.length === 0 ? (
        <div className="table-empty">
          <p>No salary structures found. Add one in backend/data/salary_structures.json.</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="employee-table payroll-table" aria-label="Monthly payroll summary">
            <thead>
              <tr>
                <th scope="col">Employee</th>
                <th scope="col">Department</th>
                <th scope="col">Paid days</th>
                <th scope="col">Gross</th>
                <th scope="col">Net pay</th>
                <th scope="col">PF</th>
                <th scope="col">ESI</th>
                <th scope="col">PT</th>
                <th scope="col">TDS</th>
                <th scope="col" className="payroll-actions-col"><span className="sr-only">Actions</span></th>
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
                  <td><strong>{inr(row.netPay)}</strong></td>
                  <td>{inr(row.deductions.pf)}</td>
                  <td>{inr(row.deductions.esi)}</td>
                  <td>{inr(row.deductions.pt)}</td>
                  <td>{inr(row.deductions.tds)}</td>
                  <td className="payroll-actions-col">
                    <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                      <Button size="sm" variant="secondary" onClick={() => setSelectedEmployeeId(row.employeeId)}>
                        View payslip
                      </Button>
                      <Can permission="payroll:process">
                        <Button size="sm" variant="ghost" onClick={() => setEditingEmployeeId(row.employeeId)}>
                          Edit salary
                        </Button>
                      </Can>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="payroll-totals-row">
                <td colSpan={3}>Totals</td>
                <td>{inr(totals.gross)}</td>
                <td><strong>{inr(totals.net)}</strong></td>
                <td>{inr(totals.pf)}</td>
                <td>{inr(totals.esi)}</td>
                <td>{inr(totals.pt)}</td>
                <td>{inr(totals.tds)}</td>
                <td className="payroll-actions-col" aria-hidden="true"></td>
              </tr>
            </tfoot>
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
          <div>
            <PayslipDetails payslip={payslip} />
            <div className="form-actions">
              <Button type="button" variant="secondary" onClick={() => window.print()}>
                Print payslip
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={editingEmployeeId != null}
        title="Edit salary structure"
        onClose={() => setEditingEmployeeId(null)}
        size="sm"
      >
        <form
          noValidate
          className="employee-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (editingEmployeeId == null) return;
            try {
              await updateSalary.mutateAsync({
                employeeId: editingEmployeeId,
                data: {
                  basic: Number(salaryForm.basic) || 0,
                  hra: Number(salaryForm.hra) || 0,
                  conveyance: Number(salaryForm.conveyance) || 0,
                  specialAllowance: Number(salaryForm.specialAllowance) || 0,
                },
              });
              setEditingEmployeeId(null);
            } catch {
              // Mutation onError already showed the API message; keep the form open.
            }
          }}
        >
          <div className="form-group">
            <label htmlFor="salary-basic">Basic salary (₹/month)</label>
            <input id="salary-basic" type="number" min="0" className="form-input" value={salaryForm.basic}
              onChange={e => setSalaryForm({ ...salaryForm, basic: e.target.value })} disabled={updateSalary.isPending} />
          </div>
          <div className="form-group">
            <label htmlFor="salary-hra">HRA (₹/month)</label>
            <input id="salary-hra" type="number" min="0" className="form-input" value={salaryForm.hra}
              onChange={e => setSalaryForm({ ...salaryForm, hra: e.target.value })} disabled={updateSalary.isPending} />
          </div>
          <div className="form-group">
            <label htmlFor="salary-conveyance">Conveyance (₹/month)</label>
            <input id="salary-conveyance" type="number" min="0" className="form-input" value={salaryForm.conveyance}
              onChange={e => setSalaryForm({ ...salaryForm, conveyance: e.target.value })} disabled={updateSalary.isPending} />
          </div>
          <div className="form-group">
            <label htmlFor="salary-special">Special allowance (₹/month)</label>
            <input id="salary-special" type="number" min="0" className="form-input" value={salaryForm.specialAllowance}
              onChange={e => setSalaryForm({ ...salaryForm, specialAllowance: e.target.value })} disabled={updateSalary.isPending} />
          </div>
          <div className="form-actions">
            <Button type="button" variant="ghost" onClick={() => setEditingEmployeeId(null)} disabled={updateSalary.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={updateSalary.isPending} disabled={updateSalary.isPending}>
              {updateSalary.isPending ? <LoadingSpinner size="sm" /> : 'Save salary'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
