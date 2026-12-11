import { api } from '@services/api';
import type {
  AttendanceListResponse,
  AttendanceResponse,
  AttendanceQueryParams,
  AttendanceFormData
} from './types';

// CONCEPT: Query Keys Factory (attendance)
// What it does: One object generating every attendance query key. Filter params
// are included in the list key so different filter sets get separate cache
// entries. The detail key supports single-record fetches.
//
// Query Key Structure:
// ['attendance']                              - all attendance queries
// ['attendance', { list: params }]            - specific list + filters
// ['attendance', { detail: id }]              - single record
export const attendanceKeys = {
  all: ['attendance'] as const,
  lists: () => [...attendanceKeys.all, 'list'] as const,
  list: (params: AttendanceQueryParams) =>
    [...attendanceKeys.lists(), params] as const,
  details: () => [...attendanceKeys.all, 'detail'] as const,
  detail: (id: number) => [...attendanceKeys.details(), id] as const,
};

// Query functions — pure API calls typed against the server envelope.
export async function fetchAttendance(
  params: AttendanceQueryParams = {}
): Promise<AttendanceListResponse> {
  // axios serializes params to the query string automatically.
  const response = await api.get<AttendanceListResponse>('/attendance', {
    params
  });
  return response.data;
}

export async function fetchAttendanceRecord(
  id: number
): Promise<AttendanceResponse> {
  const response = await api.get<AttendanceResponse>(`/attendance/${id}`);
  return response.data;
}

export async function createAttendance(
  data: AttendanceFormData
): Promise<AttendanceResponse> {
  const response = await api.post<AttendanceResponse>('/attendance', data);
  return response.data;
}
