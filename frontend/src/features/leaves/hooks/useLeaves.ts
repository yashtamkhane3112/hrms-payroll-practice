import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  leaveKeys,
  fetchLeaves,
  createLeave,
  updateLeaveStatus
} from '../api';
import type { LeaveQueryParams, LeaveFormData } from '../types';
import { getApiErrorMessage } from '@shared/utils/apiError';
import toast from 'react-hot-toast';

// CONCEPT: useLeaves - List Query Hook
// What it does: Fetches the paginated leave list with filters.
// staleTime 1 min — leave applications/approvals change during the day.
export function useLeaves(params: LeaveQueryParams = {}) {
  return useQuery({
    queryKey: leaveKeys.list(params),
    queryFn: () => fetchLeaves(params),
    staleTime: 1000 * 60 * 1,
    refetchOnWindowFocus: true
  });
}

// CONCEPT: useLeavesMutations
// What it does: Create a leave application and approve/reject a leave.
// Both invalidate all leave list queries on success so the table (and any
// dashboard counters) reflect the new state.
export function useLeavesMutations() {
  const queryClient = useQueryClient();

  const create = useMutation({
    mutationFn: (data: LeaveFormData) => createLeave(data),
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({ queryKey: leaveKeys.all });
      toast.success(
        `Leave applied for employee #${variables.employeeId} (status: pending)`
      );
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to apply for leave'));
    }
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: { status: 'approved' | 'rejected' } }) =>
      updateLeaveStatus(id, payload),
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({ queryKey: leaveKeys.all });
      toast.success(`Leave #${variables.id} ${variables.payload.status}`);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to update leave status'));
    }
  });

  return { create, updateStatus };
}
