import { z } from 'zod';

// CONCEPT: Leave Form Schema (client-side, zod v4)
// What it does: Validates the leave application before it hits the network.
// Mirrors the backend leaveSchema exactly:
//   - employeeId positive int
//   - type: Casual | Sick | Earned
//   - startDate / endDate: YYYY-MM-DD
//   - reason: min 5 chars
//   - endDate >= startDate (cross-field, applied via refine helper below)
export const leaveFormSchema = z.object({
  employeeId: z.number().int().positive(),
  type: z.enum(['Casual', 'Sick', 'Earned']),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  reason: z.string().min(5, 'Reason must be at least 5 characters')
});

// Cross-field rule the schema can't express alone: endDate must be on or after startDate.
// Backend enforces this too; client check gives instant feedback.
export function validateLeaveDates(data: { startDate: string; endDate: string }): string | null {
  if (data.endDate < data.startDate) return 'End date must be on or after start date.';
  return null;
}

export type LeaveFormData = z.infer<typeof leaveFormSchema>;
