import { z } from 'zod';
import { departmentSchema } from './types';

// CONCEPT: Schema Export
// What it does: Re-exports the Zod schema for use in forms.
// Why we use it: Same pattern as the employees feature — the form schema omits
// `id` because the server assigns IDs, never the client.

export const departmentFormSchema = departmentSchema.omit({ id: true });

// For create (name required)
export const departmentCreateSchema = departmentFormSchema.required({ name: true });

// For update (all fields optional — partial PATCH)
export const departmentUpdateSchema = departmentFormSchema.partial();

export type DepartmentFormData = z.infer<typeof departmentFormSchema>;
export type DepartmentCreateData = z.infer<typeof departmentCreateSchema>;
export type DepartmentUpdateData = z.infer<typeof departmentUpdateSchema>;
