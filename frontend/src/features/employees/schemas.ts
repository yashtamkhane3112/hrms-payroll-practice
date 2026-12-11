import { z } from 'zod';
import { employeeSchema } from './types';

// CONCEPT: Schema Export
// What it does: Re-exports the Zod schema for use in forms and API validation.
// Why we use it: Centralizes schema definition; form and API can import from here.
// The schema is used by both React Hook Form (zodResolver) and the mock API server.

// The form always initializes status and skills, so make them required in the
// form schema (the underlying record schema keeps `.default()` semantics for
// API payload parsing).
export const employeeFormSchema = employeeSchema.omit({ id: true }).extend({
  status: z.enum(['active', 'inactive']),
  skills: z.array(z.string()),
});

// CONCEPT: Form-field validation shape vs. domain shape
// React Hook Form's useFieldArray only supports arrays of OBJECTS, so `skills`
// is edited as [{ value: string }] rows. The domain record still stores plain
// strings; EmployeeForm flattens the rows on submit. Keeping the two shapes
// separate avoids hacks and keeps one validation source of truth.
export const employeeRHFValueSchema = employeeFormSchema.extend({
  skills: z.array(z.object({ value: z.string() })),
});

// For create (all fields required except phone and skills)
export const employeeCreateSchema = employeeFormSchema.required({
  name: true,
  email: true,
  departmentId: true,
  designation: true,
  joiningDate: true
});

// For update (all fields optional)
export const employeeUpdateSchema = employeeFormSchema.partial();

export type EmployeeFormData = z.infer<typeof employeeFormSchema>;
export type EmployeeRHFValueData = z.infer<typeof employeeRHFValueSchema>;
export type EmployeeCreateData = z.infer<typeof employeeCreateSchema>;
export type EmployeeUpdateData = z.infer<typeof employeeUpdateSchema>;