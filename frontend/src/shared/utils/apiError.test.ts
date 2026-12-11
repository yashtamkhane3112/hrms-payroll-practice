import { describe, it, expect } from 'vitest';
import { AxiosError } from 'axios';
import type { AxiosResponse } from 'axios';
import { getApiErrorMessage } from './apiError';

function axiosErrorWith(message: string): AxiosError {
  const error = new AxiosError('Request failed with status code 409');
  error.response = {
    data: { error: { message } },
    status: 409,
    statusText: 'Conflict',
    headers: {},
    config: {} as never
  } as AxiosResponse;
  return error;
}

describe('getApiErrorMessage', () => {
  it('prefers the API envelope message over the generic axios message', () => {
    expect(getApiErrorMessage(axiosErrorWith('Department has employees'), 'Delete failed'))
      .toBe('Department has employees');
  });

  it('falls back when an axios error has no envelope message', () => {
    const error = new AxiosError('Network Error');
    expect(getApiErrorMessage(error, 'Could not reach the server'))
      .toBe('Could not reach the server');
  });

  it('keeps readable non-axios Error messages', () => {
    expect(getApiErrorMessage(new Error('Custom failure'), 'Fallback'))
      .toBe('Custom failure');
  });

  it('falls back for unknown values', () => {
    expect(getApiErrorMessage('not an error', 'Fallback')).toBe('Fallback');
  });
});
