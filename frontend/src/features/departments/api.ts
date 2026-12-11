import { api } from '@services/api';
import type {
  Department,
  DepartmentWithCount,
  DepartmentListResponse,
  DepartmentResponse,
  DepartmentDeleteResponse,
  DepartmentQueryParams
} from './types';

// CONCEPT: Query Keys Factory (departments)
// What it does: Same pattern as employeeKeys — a single object that generates
// every query key this feature uses.
// Why we use it: Consistent, serializable keys mean TanStack Query's cache and
// its partial-matching invalidation work predictably:
//   invalidateQueries({ queryKey: departmentKeys.all })
// matches ALL department queries (lists and details) at once.

export const departmentKeys = {
  all: ['departments'] as const,
  lists: () => [...departmentKeys.all, 'list'] as const,
  list: (params: DepartmentQueryParams) => [...departmentKeys.lists(), params] as const,
  details: () => [...departmentKeys.all, 'detail'] as const,
  detail: (id: number) => [...departmentKeys.details(), id] as const,
};

// Query functions - pure API calls, no state. TanStack Query owns the caching.

export async function fetchDepartments(params: DepartmentQueryParams = {}): Promise<DepartmentListResponse> {
  const response = await api.get<DepartmentListResponse>('/departments', { params });
  return response.data;
}

export async function fetchDepartment(id: number): Promise<DepartmentResponse> {
  const response = await api.get<DepartmentResponse>(`/departments/${id}`);
  return response.data;
}

export async function createDepartment(data: Omit<Department, 'id'>): Promise<DepartmentResponse> {
  const response = await api.post<DepartmentResponse>('/departments', data);
  return response.data;
}

export async function updateDepartment(id: number, data: Partial<Department>): Promise<DepartmentResponse> {
  const response = await api.patch<DepartmentResponse>(`/departments/${id}`, data);
  return response.data;
}

export async function deleteDepartment(id: number): Promise<DepartmentDeleteResponse> {
  const response = await api.delete<DepartmentDeleteResponse>(`/departments/${id}`);
  return response.data;
}

export type { DepartmentWithCount };
