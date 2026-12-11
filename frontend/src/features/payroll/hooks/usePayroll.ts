import { useQuery } from '@tanstack/react-query';
import { payrollKeys, fetchPayrollSummary, fetchPayslip } from '../api';

export function usePayrollSummary(month: string) {
  return useQuery({
    queryKey: payrollKeys.summary(month),
    queryFn: () => fetchPayrollSummary(month),
    staleTime: 1000 * 60,
  });
}

export function usePayslip(employeeId: number | null, month: string) {
  return useQuery({
    queryKey: payrollKeys.payslip(employeeId ?? 0, month),
    queryFn: () => fetchPayslip(employeeId!, month),
    enabled: employeeId != null,
    staleTime: 1000 * 60,
  });
}
