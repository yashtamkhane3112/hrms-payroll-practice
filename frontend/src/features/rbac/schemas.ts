import { z } from 'zod';

// CONCEPT: Client-side Zod for the RBAC create dialogs
// What it does: Validates the two small forms (new role, new permission key)
// before they ever hit the network. Mirrors the backend's Zod schemas exactly —
// client validation is UX (instant feedback), server validation is security.
// The backend rules they mirror:
//   - roleSchema: name 2..50 chars, description max 200
//   - permissionSchema: key must match /^[a-z]+(:[a-z*]+)+$/

export const rbacRoleFormSchema = z.object({
  name: z.string().min(2, 'Role name must be at least 2 characters').max(50, 'Max 50 characters'),
  description: z.string().max(200, 'Max 200 characters').optional()
});

export const rbacPermissionFormSchema = z.object({
  key: z
    .string()
    .regex(/^[a-z]+(:[a-z*]+)+$/, 'Use the form "resource:action", e.g. "report:export"'),
  description: z.string().max(200, 'Max 200 characters').optional()
});

export type RbacRoleFormData = z.infer<typeof rbacRoleFormSchema>;
export type RbacPermissionFormData = z.infer<typeof rbacPermissionFormSchema>;
