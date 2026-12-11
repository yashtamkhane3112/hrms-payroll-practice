import { z } from 'zod';

// CONCEPT: Zod Schema for Employee
// What it does: Defines validation rules for employee data.
// Why we use it: Single source of truth for validation (client + server).
// The server uses the same schema, ensuring consistency.
// TypeScript infers the type automatically via z.infer<>.

export const employeeSchema = z.object({
  id: z.number().int().positive().optional(), // Optional for create, required for update
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
  // CONCEPT: Foreign Key on the Client
  // What it does: Employees store a department ID, not a department name.
  // Why we use it: IDs are stable references — a department rename never breaks
  // employee records. The UI resolves the ID back to a name for display.
  departmentId: z.number({ message: 'Department is required' }).int().positive('Department is required'),
  designation: z.string().min(1, 'Designation is required'),
  joiningDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  status: z.enum(['active', 'inactive']).default('active'),
  skills: z.array(z.string()).default([])
});

// Type inferred from Zod schema - no manual type maintenance needed.
export type Employee = z.infer<typeof employeeSchema>;

// For form data (all fields optional during editing, required for create)
export type EmployeeFormData = Omit<Employee, 'id'> & { id?: number };

// API response types
export interface EmployeeListResponse {
  success: true;
  data: Employee[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface EmployeeResponse {
  success: true;
  data: Employee;
}

export interface EmployeeDeleteResponse {
  success: true;
  data: { message: string };
}

// Query parameters for list endpoint
export interface EmployeeQueryParams {
  q?: string;
  departmentId?: number;
  status?: 'active' | 'inactive';
  page?: number;
  limit?: number;
  sort?: 'name' | 'email' | 'departmentId' | 'designation' | 'joiningDate' | 'status';
  order?: 'asc' | 'desc';
}