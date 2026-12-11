import { describe, it, expect } from 'vitest';
import { cn } from './cn';

describe('cn', () => {
  it('joins truthy class names with spaces', () => {
    expect(cn('btn', 'btn-primary')).toBe('btn btn-primary');
  });

  it('drops falsy values so conditional classes stay readable', () => {
    expect(cn('btn', undefined, null, false, 'btn-sm')).toBe('btn btn-sm');
  });

  it('returns an empty string when nothing is passed', () => {
    expect(cn()).toBe('');
  });
});
