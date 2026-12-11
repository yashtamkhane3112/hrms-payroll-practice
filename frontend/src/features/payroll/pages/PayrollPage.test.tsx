import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PayrollPage } from './PayrollPage';

const payslip = {
  employeeId: 1,
  employeeName: 'Asha Rao',
  email: 'asha@example.com',
  designation: 'Frontend Dev',
  departmentId: 1,
  departmentName: 'Engineering',
  month: '2026-11',
  workingDays: 21,
  paidDays: 21,
  earnings: { basic: 45000, hra: 18000, conveyance: 3000, specialAllowance: 10000, gross: 76000 },
  deductions: { pf: 1800, esi: 0, pt: 200, tds: 3900, totalDeductions: 5900 },
  netPay: 70100,
};

vi.mock('../hooks/usePayroll', () => ({
  usePayrollSummary: () => ({
    data: { data: [payslip] },
    isLoading: false,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
  }),
  usePayslip: () => ({
    data: { data: payslip },
    isLoading: false,
  }),
  useSalaryStructure: () => ({
    data: { data: { id: 1, employeeId: 1, basic: 45000, hra: 18000, conveyance: 3000, specialAllowance: 10000 } },
    isLoading: false,
  }),
  useUpdateSalaryStructure: () => ({
    mutateAsync: vi.fn().mockResolvedValue(undefined),
    isPending: false,
  }),
}));

describe('PayrollPage', () => {
  it('shows the monthly summary and opens the payslip detail', async () => {
    render(<PayrollPage />);

    expect(screen.getByText('Asha Rao')).toBeInTheDocument();
    expect(screen.getByText('₹70,100')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'View payslip' }));

    expect(await screen.findByText('Payslip — 2026-11')).toBeInTheDocument();
    expect(screen.getByText('Basic')).toBeInTheDocument();
    expect(screen.getByText('Professional tax')).toBeInTheDocument();
    // "Net pay" is both the table column header and a modal row label.
    expect(screen.getAllByText('Net pay').length).toBeGreaterThan(0);
  });
});
