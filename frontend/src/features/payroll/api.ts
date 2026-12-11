import { api } from '@services/api';
import type {
  PayrollSummaryResponse,
  PayslipResponse,
  SalaryStructureResponse,
  UpdateSalaryStructurePayload,
} from './types';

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

export async function fetchSalaryStructure(employeeId: number): Promise<SalaryStructureResponse> {
  const response = await api.get<SalaryStructureResponse>(`/payroll/structures/${employeeId}`);
  return response.data;
}

export async function updateSalaryStructure(
  employeeId: number,
  data: UpdateSalaryStructurePayload
): Promise<SalaryStructureResponse> {
  const response = await api.put<SalaryStructureResponse>(`/payroll/structures/${employeeId}`, data);
  return response.data;
}

export async function fetchMyPayslip(month: string): Promise<PayslipResponse> {
  const response = await api.get<PayslipResponse>('/payroll/my-payslip', { params: { month } });
  return response.data;
}

export async function fetchPayslip(employeeId: number, month: string): Promise<PayslipResponse> {
  const response = await api.get<PayslipResponse>(`/payroll/payslip/${employeeId}`, { params: { month } });
  return response.data;
}
