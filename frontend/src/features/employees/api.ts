import { api } from '@services/api';
import type { Employee, EmployeeListResponse, EmployeeResponse, EmployeeQueryParams } from './types';

// CONCEPT: Query Keys Factory
// What it does: Creates consistent, serializable query keys for TanStack Query.
// Why we use it:
//   - Query keys must be unique and stable for caching to work correctly.
//   - Including filter params in the key means different filters = different cache entries.
//   - This factory ensures keys are structured consistently across the app.
//   - Using arrays allows TanStack Query to do partial matching (e.g., invalidate all employee queries).
//
// Query Key Structure:
// ['employees']                    - all employees queries
// ['employees', { list: params }] - specific list with filters
// ['employees', { detail: id }]   - single employee detail

export const employeeKeys = {
  all: ['employees'] as const,
  lists: () => [...employeeKeys.all, 'list'] as const,
  list: (params: EmployeeQueryParams) => [...employeeKeys.lists(), params] as const,
  details: () => [...employeeKeys.all, 'detail'] as const,
  detail: (id: number) => [...employeeKeys.details(), id] as const,
};

// CONCEPT: Query Functions
// What they do: Fetch data from the API with proper typing.
// Why we use them: Separates API logic from components; enables reuse and testing.
// Each function returns a Promise that TanStack Query will manage.

export async function fetchEmployees(params: EmployeeQueryParams = {}): Promise<EmployeeListResponse> {
  // CONCEPT: Passing params to axios
  // What it does: Automatically serializes the params object to query string.
  // Why we use it: Clean separation of URL and query parameters.
  // Example: params = { page: 1, limit: 10, q: 'john' } -> /api/employees?page=1&limit=10&q=john
  const response = await api.get<EmployeeListResponse>('/employees', { params });
  return response.data;
}

export async function fetchEmployee(id: number): Promise<EmployeeResponse> {
  const response = await api.get<EmployeeResponse>(`/employees/${id}`);
  return response.data;
}

export async function createEmployee(data: Omit<Employee, 'id'>): Promise<EmployeeResponse> {
  const response = await api.post<EmployeeResponse>('/employees', data);
  return response.data;
}

export async function updateEmployee(id: number, data: Partial<Employee>): Promise<EmployeeResponse> {
  const response = await api.patch<EmployeeResponse>(`/employees/${id}`, data);
  return response.data;
}

export async function deleteEmployee(id: number): Promise<{ success: true; data: { message: string } }> {
  const response = await api.delete(`/employees/${id}`);
  return response.data;
}