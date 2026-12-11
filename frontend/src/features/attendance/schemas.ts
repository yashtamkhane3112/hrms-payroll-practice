import { z } from 'zod';

// CONCEPT: Attendance Form Schema (client-side, zod v4)
// What it does: Validates the clock-in/out form before it hits the network.
// Why client validation: instant feedback (invalid date, missing status) without
// a round trip. Server validation (backend attendanceSchema) is the source of
// truth for security.
// The rules mirror the backend exactly so a payload that passes here passes
// there too.
//
// Cross-field rule: checkOut must not be earlier than checkIn when both set.
// We apply this via refine on the form data at submit time (helper below).
export const attendanceFormSchema = z.object({
  employeeId: z.number().int().positive(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  status: z.enum(['present', 'absent', 'late', 'half-day']),
  checkIn: z
    .string()
    .regex(/^\d{2}:\d{2}$/, 'Invalid time format (HH:MM)')
    .optional()
    .or(z.literal('')),
  checkOut: z
    .string()
    .regex(/^\d{2}:\d{2}$/, 'Invalid time format (HH:MM)')
    .optional()
    .or(z.literal(''))
});

export function validateCheckOutBeforeCheckIn(data: {
  checkIn?: string;
  checkOut?: string;
}): string | null {
  if (!data.checkIn || !data.checkOut) return null;
  const [ih, im] = data.checkIn.split(':').map(Number);
  const [oh, om] = data.checkOut.split(':').map(Number);
  const inMins = ih * 60 + im;
  const outMins = oh * 60 + om;
  if (outMins < inMins) return 'Check-out cannot be earlier than check-in.';
  return null;
}

export type AttendanceFormData = z.infer<typeof attendanceFormSchema>;
