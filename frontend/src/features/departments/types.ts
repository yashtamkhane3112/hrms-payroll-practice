import { z } from 'zod';

// CONCEPT: Zod Schema for Department
// What it does: Defines validation rules for department data on the client.
// Why we use it: Same "single source of truth" pattern as employees —
// TypeScript types are inferred, and React Hook Form uses this via zodResolver.
// Note: employeeCount is NOT in the schema. It's computed by the server at read
// time (a "join"), not stored, so we keep it out of the persisted-data shape.
export const departmentSchema = z.object({
  id: z.number().int().positive().optional(), // Optional for create, present in responses
  name: z.string().min(2, 'Department name must be at least 2 characters')
});

// Type inferred from Zod schema - no manual type maintenance needed.
export type Department = z.infer<typeof departmentSchema>;

// A department as the list endpoint returns it (with the computed count).
export interface DepartmentWithCount extends Department {
  employeeCount: number;
}

// API response types
export interface DepartmentListResponse {
  success: true;
  data: DepartmentWithCount[];
  meta: { total: number };
}

export interface DepartmentResponse {
  success: true;
  data: DepartmentWithCount;
}

export interface DepartmentDeleteResponse {
  success: true;
  data: { message: string };
}

// Query parameters for the list endpoint
export interface DepartmentQueryParams {
  sort?: 'id' | 'name';
  order?: 'asc' | 'desc';
}
