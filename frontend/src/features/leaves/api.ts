import { api } from '@services/api';
import type {
  LeaveListResponse,
  LeaveResponse,
  LeaveQueryParams,
  LeaveFormData
} from './types';

export const leaveKeys = {
  all: ['leaves'] as const,
  lists: () => [...leaveKeys.all, 'list'] as const,
  list: (params: LeaveQueryParams) => [...leaveKeys.lists(), params] as const,
  details: () => [...leaveKeys.all, 'detail'] as const,
  detail: (id: number) => [...leaveKeys.details(), id] as const,
};

export async function fetchLeaves(params: LeaveQueryParams = {}): Promise<LeaveListResponse> {
  const response = await api.get<LeaveListResponse>('/leaves', { params });
  return response.data;
}

export async function createLeave(data: LeaveFormData): Promise<LeaveResponse> {
  const response = await api.post<LeaveResponse>('/leaves', data);
  return response.data;
}

export interface LeaveStatusPayload {
  status: 'approved' | 'rejected';
}

export async function updateLeaveStatus(
  id: number,
  payload: LeaveStatusPayload
): Promise<LeaveResponse> {
  const response = await api.patch<LeaveResponse>(`/leaves/${id}`, payload);
  return response.data;
}
