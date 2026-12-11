import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { payrollKeys, fetchPayrollSummary, fetchPayslip, fetchMyPayslip, fetchSalaryStructure, updateSalaryStructure } from '../api';
import { getApiErrorMessage } from '@shared/utils/apiError';
import type { UpdateSalaryStructurePayload } from '../types';
import toast from 'react-hot-toast';

export function usePayrollSummary(month: string, enabled = true) {
  return useQuery({
    queryKey: payrollKeys.summary(month),
    queryFn: () => fetchPayrollSummary(month),
    enabled,
    staleTime: 1000 * 60,
  });
}

export function useMyPayslip(month: string, enabled = true) {
  return useQuery({
    queryKey: [...payrollKeys.all, 'my-payslip', month] as const,
    queryFn: () => fetchMyPayslip(month),
    enabled,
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

export function useSalaryStructure(employeeId: number | null) {
  return useQuery({
    queryKey: [...payrollKeys.all, 'structure', employeeId ?? 0] as const,
    queryFn: () => fetchSalaryStructure(employeeId!),
    enabled: employeeId != null,
    staleTime: 1000 * 60,
  });
}

export function useUpdateSalaryStructure() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ employeeId, data }: { employeeId: number; data: UpdateSalaryStructurePayload }) =>
      updateSalaryStructure(employeeId, data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: payrollKeys.all });
      toast.success('Salary structure updated');
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to update salary structure'));
    },
  });
}
