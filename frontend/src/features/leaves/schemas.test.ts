import { describe, it, expect } from 'vitest';
import { leaveFormSchema, validateLeaveDates } from './schemas';

describe('leave form validation', () => {
  const valid = {
    employeeId: 1,
    type: 'Casual' as const,
    startDate: '2026-12-10',
    endDate: '2026-12-12',
    reason: 'Family function'
  };

  it('accepts a valid leave request', () => {
    expect(leaveFormSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects a reason shorter than 5 characters', () => {
    const result = leaveFormSchema.safeParse({ ...valid, reason: 'busy' });
    expect(result.success).toBe(false);
  });

  it('rejects an unknown leave type', () => {
    const result = leaveFormSchema.safeParse({ ...valid, type: 'Vacation' });
    expect(result.success).toBe(false);
  });

  it('flags an end date before the start date', () => {
    expect(validateLeaveDates({ startDate: '2026-12-10', endDate: '2026-12-01' }))
      .toMatch(/on or after/i);
  });

  it('allows a single-day leave', () => {
    expect(validateLeaveDates({ startDate: '2026-12-10', endDate: '2026-12-10' }))
      .toBeNull();
  });
});
