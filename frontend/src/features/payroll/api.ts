import { api } from '@services/api';
import type { PayrollSummaryResponse, PayslipResponse } from './types';

export const payrollKeys = {
  all: ['payroll'] as const,
  summary: (month: string) => [...payrollKeys.all, 'summary', month] as const,
  payslip: (employeeId: number, month: string) =>
    [...payrollKeys.all, 'payslip', employeeId, month] as const,
};

export async function fetchPayrollSummary(month: string): Promise<PayrollSummaryResponse> {
  const response = await api.get<PayrollSummaryResponse>('/payroll/summary', { params: { month } });
  return response.data;
}

export async function fetchPayslip(employeeId: number, month: string): Promise<PayslipResponse> {
  const response = await api.get<PayslipResponse>(`/payroll/payslip/${employeeId}`, { params: { month } });
  return response.data;
}
