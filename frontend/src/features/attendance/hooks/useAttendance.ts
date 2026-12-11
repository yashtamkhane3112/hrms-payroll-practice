import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  attendanceKeys,
  fetchAttendance,
  createAttendance
} from '../api';
import type { AttendanceQueryParams, AttendanceFormData } from '../types';
import { getApiErrorMessage } from '@shared/utils/apiError';
import toast from 'react-hot-toast';

// CONCEPT: useAttendance - List Query Hook
// What it does: Fetches the paginated attendance list with filters.
// Why staleTime is short (1 min): attendance changes during the day as people
// clock in/out, so we want fresher data than departments (10 min).
// refetchOnWindowFocus keeps the list current when the user returns to the tab.
export function useAttendance(params: AttendanceQueryParams = {}) {
  return useQuery({
    queryKey: attendanceKeys.list(params),
    queryFn: () => fetchAttendance(params),
    staleTime: 1000 * 60 * 1,
    refetchOnWindowFocus: true
  });
}

// CONCEPT: useAttendanceMutations - Create (clock-in/out)
// What it does: Creates a single attendance record. On success it invalidates
// all attendance list queries so the table refreshes with the new record,
// then shows a toast.
// Why invalidate all attendance lists: the new record could appear under any
// filter (e.g. viewing "absent" then clocking in as "present" moves it between
// filtered views). Simpler and correct than surgically updating the cache.
export function useAttendanceCreate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: AttendanceFormData) => createAttendance(data),
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({ queryKey: attendanceKeys.all });
      toast.success(
        `Attendance recorded for employee #${variables.employeeId}`
      );
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to record attendance'));
    }
  });
}
