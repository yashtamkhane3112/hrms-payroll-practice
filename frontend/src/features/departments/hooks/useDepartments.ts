import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  departmentKeys,
  fetchDepartments,
  fetchDepartment,
  createDepartment,
  updateDepartment,
  deleteDepartment
} from '../api';
import type { Department, DepartmentQueryParams, DepartmentResponse } from '../types';
import { getApiErrorMessage } from '@shared/utils/apiError';
import toast from 'react-hot-toast';

// CONCEPT: useDepartments - List Query Hook
// What it does: Fetches the department list (with employeeCount).
// Why we use it: Departments change rarely, so they get an even longer
// staleTime than employees (10 min). Many components consume this list:
//   - DepartmentsPage (the table)
//   - EmployeeForm (the department <select>)
//   - EmployeeTable (resolving departmentId -> name for display)
// All of them share ONE cache entry because they all use the same query key.

export function useDepartments(params: DepartmentQueryParams = {}) {
  return useQuery({
    queryKey: departmentKeys.list(params),
    queryFn: () => fetchDepartments(params),
    staleTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false,
    gcTime: 1000 * 60 * 30,
  });
}

// CONCEPT: useDepartment - Detail Query Hook
export function useDepartment(id: number | undefined) {
  return useQuery({
    queryKey: departmentKeys.detail(id!),
    queryFn: () => fetchDepartment(id!),
    enabled: !!id && id > 0,
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 30,
  });
}

// CONCEPT: useDepartmentMutations
// What it does: Create/update/delete mutations with optimistic updates.
//
// IMPORTANT DESIGN DECISION — why we invalidate ONLY department queries here:
// Employees reference departments by departmentId (an integer), so renaming a
// department changes NOTHING in any employee record. The employee table displays
// the department name by looking the ID up in the departments cache — which this
// invalidation refetches. This is the payoff of the ID-based design: one rename
// = one departments refetch, zero employee refetches.
//
// Compare with a name-based design, where renaming would require rewriting
// every employee record AND refetching every employee list.

export function useDepartmentMutations() {
  const queryClient = useQueryClient();

  // Create Mutation
  const createMutation = useMutation({
    mutationFn: (data: Omit<Department, 'id'>) => createDepartment(data),
    // CONCEPT: onMutate for Optimistic Create
    // What it does: Adds the new department to the cache immediately, before
    // the server responds. The UI updates instantly; the server confirms later.
    onMutate: async (newDept) => {
      // Cancel in-flight list refetches so they don't overwrite the optimistic data
      await queryClient.cancelQueries({ queryKey: departmentKeys.lists() });

      // Snapshot for rollback if the server rejects the create
      const previousLists = queryClient.getQueriesData({ queryKey: departmentKeys.lists() });

      queryClient.setQueriesData<{ data: { id: number; name: string; employeeCount: number }[]; meta: { total: number } }>(
        { queryKey: departmentKeys.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: [...old.data, { id: -Date.now(), name: newDept.name, employeeCount: 0 }],
            meta: { ...old.meta, total: old.meta.total + 1 }
          };
        }
      );

      return { previousLists };
    },
    onError: (error, _variables, context) => {
      // Rollback: restore every list cache entry we touched
      if (context?.previousLists) {
        for (const [key, value] of context.previousLists) {
          queryClient.setQueryData(key, value);
        }
      }
      toast.error(getApiErrorMessage(error, 'Failed to create department'));
    },
    onSuccess: () => {
      toast.success('Department created successfully');
    },
    onSettled: () => {
      // Always refetch after settle — replaces the temporary negative ID
      // with the real server-assigned ID.
      queryClient.invalidateQueries({ queryKey: departmentKeys.all });
    },
  });

  // Update Mutation (rename)
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Department> }) => updateDepartment(id, data),
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: departmentKeys.all });

      const previousLists = queryClient.getQueriesData({ queryKey: departmentKeys.lists() });
      const previousDetail = queryClient.getQueryData<DepartmentResponse>(departmentKeys.detail(id));

      // Optimistic rename: patch every list cache entry
      queryClient.setQueriesData<{ data: { id: number; name: string; employeeCount: number }[]; meta: { total: number } }>(
        { queryKey: departmentKeys.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map((d) => (d.id === id ? { ...d, ...data } : d))
          };
        }
      );

      // Optimistic rename: patch the detail cache (if loaded)
      queryClient.setQueryData(departmentKeys.detail(id), (old: typeof previousDetail) => {
        if (!old) return old;
        return { ...old, data: { ...old.data, ...data } };
      });

      return { previousLists, previousDetail };
    },
    onError: (error, variables, context) => {
      if (context?.previousLists) {
        for (const [key, value] of context.previousLists) {
          queryClient.setQueryData(key, value);
        }
      }
      if (context?.previousDetail) {
        queryClient.setQueryData(departmentKeys.detail(variables.id), context.previousDetail);
      }
      toast.error(getApiErrorMessage(error, 'Failed to update department'));
    },
    onSuccess: () => {
      toast.success('Department updated successfully');
    },
    onSettled: (_data, _error, variables) => {
      queryClient.invalidateQueries({ queryKey: departmentKeys.all });
      queryClient.invalidateQueries({ queryKey: departmentKeys.detail(variables.id) });
    },
  });

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteDepartment(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: departmentKeys.lists() });

      const previousLists = queryClient.getQueriesData({ queryKey: departmentKeys.lists() });

      queryClient.setQueriesData<{ data: { id: number; name: string; employeeCount: number }[]; meta: { total: number } }>(
        { queryKey: departmentKeys.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.filter((d) => d.id !== id),
            meta: { ...old.meta, total: old.meta.total - 1 }
          };
        }
      );

      return { previousLists };
    },
    onError: (error, _variables, context) => {
      if (context?.previousLists) {
        for (const [key, value] of context.previousLists) {
          queryClient.setQueryData(key, value);
        }
      }
      toast.error(getApiErrorMessage(error, 'Failed to delete department'));
    },
    onSuccess: () => {
      toast.success('Department deleted successfully');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: departmentKeys.all });
    },
  });

  return {
    create: createMutation,
    update: updateMutation,
    delete: deleteMutation,
  };
}
