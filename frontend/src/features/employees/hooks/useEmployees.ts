import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { employeeKeys, fetchEmployees, fetchEmployee, createEmployee, updateEmployee, deleteEmployee } from '../api';
import type { Employee, EmployeeListResponse, EmployeeQueryParams, EmployeeResponse } from '../types';
import { getApiErrorMessage } from '@shared/utils/apiError';
import toast from 'react-hot-toast';

// CONCEPT: useEmployees - List Query Hook
// What it does: Fetches paginated, filtered, sorted employee list.
// Why we use it: Encapsulates TanStack Query logic; components just call this hook.
// The query key includes ALL filter params, so changing any param = new cache entry.
// staleTime: 5 minutes - data considered fresh for 5 min, no refetch on window focus.
// refetchOnWindowFocus: false - prevents aggressive refetching when user switches tabs.

export function useEmployees(params: EmployeeQueryParams = {}) {
  return useQuery({
    queryKey: employeeKeys.list(params),
    queryFn: () => fetchEmployees(params),
    // CONCEPT: staleTime
    // What it does: Time (ms) before cached data is considered "stale".
    // Why we use it: Prevents unnecessary refetches. 5 min = reasonable for employee data.
    // Background refetch only happens if data is stale AND component remounts/window focuses.
    staleTime: 1000 * 60 * 5,
    // Don't refetch on window focus - employee list doesn't change that often
    refetchOnWindowFocus: false,
    // Keep data in cache for 10 min after last component unmounts
    gcTime: 1000 * 60 * 10,
  });
}

// CONCEPT: useEmployee - Detail Query Hook
// What it does: Fetches a single employee by ID.
// Why we use it: Reusable detail fetching; enabled only when id is valid.
// enabled: !!id - prevents query from running if id is 0/undefined/null.

export function useEmployee(id: number | undefined) {
  return useQuery({
    queryKey: employeeKeys.detail(id!),
    queryFn: () => fetchEmployee(id!),
    enabled: !!id && id > 0,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
}

// CONCEPT: useEmployeeMutations - Mutation Hooks
// What it does: Provides create, update, delete mutations with cache invalidation.
// Why we use it: Centralizes mutation logic; handles optimistic updates and error handling.
// 
// OPTIMISTIC UPDATES PATTERN:
// 1. onMutate: Cancel outgoing queries, snapshot current cache, optimistically update cache
// 2. onError: Rollback to snapshot if mutation fails
// 3. onSettled: Invalidate queries to refetch fresh data (optional with full optimistic)

export function useEmployeeMutations() {
  const queryClient = useQueryClient();

  // Create Mutation
  const createMutation = useMutation({
    mutationFn: (data: Omit<Employee, 'id'>) => createEmployee(data),
    // CONCEPT: onMutate for Optimistic Create
    // What it does: Updates cache immediately before server responds.
    // Why we use it: Instant UI feedback - user sees new employee instantly.
    onMutate: async (newEmployee) => {
      // Cancel any outgoing refetches to avoid overwriting our optimistic update
      await queryClient.cancelQueries({ queryKey: employeeKeys.lists() });

      // Snapshot previous value for potential rollback. Lists are keyed by
      // filter params, so this must read ALL matching list caches — a plain
      // getQueryData(lists()) would look up the prefix key itself and return
      // undefined, silently breaking rollback.
      const previousEmployees = queryClient.getQueriesData<Pick<EmployeeListResponse, 'data' | 'meta'>>(
        { queryKey: employeeKeys.lists() }
      );

      // Optimistically add to all list caches
      queryClient.setQueriesData<Pick<EmployeeListResponse, 'data' | 'meta'>>(
        { queryKey: employeeKeys.lists() },
        (old) => {
          if (!old) return old;
          const tempId = Date.now(); // Temporary ID until server responds
          return {
            ...old,
            data: [{ ...newEmployee, id: tempId }, ...old.data],
            meta: { ...old.meta, total: old.meta.total + 1 }
          };
        }
      );

      return { previousEmployees };
    },
    onError: (error, _variables, context) => {
      // Rollback every list cache entry we touched
      context?.previousEmployees?.forEach(([key, value]) => {
        queryClient.setQueryData(key, value);
      });
      toast.error(getApiErrorMessage(error, 'Failed to create employee'));
    },
    onSuccess: (_response) => {
      toast.success('Employee created successfully');
      // Invalidate to sync with server (get real ID, etc.)
      queryClient.invalidateQueries({ queryKey: employeeKeys.lists() });
    },
    onSettled: () => {
      // Always refetch after mutation settles
      queryClient.invalidateQueries({ queryKey: employeeKeys.lists() });
    },
  });

  // Update Mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Employee> }) => updateEmployee(id, data),
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: employeeKeys.lists() });
      await queryClient.cancelQueries({ queryKey: employeeKeys.detail(id) });

      const previousLists = queryClient.getQueriesData<Pick<EmployeeListResponse, 'data' | 'meta'>>(
        { queryKey: employeeKeys.lists() }
      );
      const previousDetail = queryClient.getQueryData(employeeKeys.detail(id));

      // Optimistically update list caches
      queryClient.setQueriesData<Pick<EmployeeListResponse, 'data' | 'meta'>>(
        { queryKey: employeeKeys.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map((emp) => (emp.id === id ? { ...emp, ...data } : emp))
          };
        }
      );

      // Optimistically update detail cache
      queryClient.setQueryData(employeeKeys.detail(id), (old: EmployeeResponse | undefined) => {
        if (!old) return old;
        return { ...old, data: { ...old.data, ...data } };
      });

      return { previousLists, previousDetail };
    },
    onError: (error, variables, context) => {
      context?.previousLists?.forEach(([key, value]) => {
        queryClient.setQueryData(key, value);
      });
      if (context?.previousDetail) {
        queryClient.setQueryData(employeeKeys.detail(variables.id), context.previousDetail);
      }
      toast.error(getApiErrorMessage(error, 'Failed to update employee'));
    },
    onSuccess: () => {
      toast.success('Employee updated successfully');
    },
    onSettled: (_data, _error, variables) => {
      queryClient.invalidateQueries({ queryKey: employeeKeys.lists() });
      queryClient.invalidateQueries({ queryKey: employeeKeys.detail(variables.id) });
    },
  });

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteEmployee(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: employeeKeys.lists() });

      const previousLists = queryClient.getQueriesData<Pick<EmployeeListResponse, 'data' | 'meta'>>(
        { queryKey: employeeKeys.lists() }
      );

      // Optimistically remove from all list caches
      queryClient.setQueriesData<Pick<EmployeeListResponse, 'data' | 'meta'>>(
        { queryKey: employeeKeys.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.filter((emp) => emp.id !== id),
            meta: { ...old.meta, total: old.meta.total - 1 }
          };
        }
      );

      return { previousLists };
    },
    onError: (error, _variables, context) => {
      context?.previousLists?.forEach(([key, value]) => {
        queryClient.setQueryData(key, value);
      });
      toast.error(getApiErrorMessage(error, 'Failed to delete employee'));
    },
    onSuccess: () => {
      toast.success('Employee deleted successfully');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: employeeKeys.lists() });
    },
  });

  return {
    create: createMutation,
    update: updateMutation,
    delete: deleteMutation,
  };
}