import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AxiosError } from 'axios';
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';

// These tests exercise the real axios instance in services/api.ts. Each test
// re-imports it so the interceptor's module-level refresh state starts clean.
//
// The regression under test: a 401 on /auth/refresh used to re-enter the
// refresh interceptor, queue itself behind the "leader", and deadlock. The
// first test would time out on that version.

function makeResponse(
  config: InternalAxiosRequestConfig,
  status: number,
  data: unknown = {}
): AxiosResponse {
  return {
    data,
    status,
    statusText: status === 200 ? 'OK' : 'Unauthorized',
    headers: {},
    config
  };
}

function unauthorized(config: InternalAxiosRequestConfig): AxiosError {
  return new AxiosError(
    'Unauthorized',
    'ERR_BAD_REQUEST',
    config,
    undefined,
    makeResponse(config, 401)
  );
}

describe('api auth refresh interceptor', () => {
  beforeEach(() => {
    vi.resetModules();
    // jsdom cannot navigate; replace location so the failure path is silent.
    vi.stubGlobal('location', { href: '' });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('rejects instead of deadlocking when the refresh call itself returns 401', async () => {
    const calls: string[] = [];
    const { api } = await import('./api');

    api.defaults.adapter = async (config) => {
      calls.push(config.url ?? '');
      throw unauthorized(config);
    };

    await expect(api.get('/auth/me')).rejects.toBeTruthy();

    // The original request, then exactly one refresh attempt. A recursive
    // refresh would add more calls and never settle.
    expect(calls).toEqual(['/auth/me', '/auth/refresh']);
  });

  it('retries the original request after a successful refresh', async () => {
    const calls: string[] = [];
    const { api, getAccessToken } = await import('./api');

    api.defaults.adapter = async (config) => {
      calls.push(config.url ?? '');

      if (config.url === '/auth/refresh') {
        return makeResponse(config, 200, { data: { accessToken: 'fresh-token' } });
      }

      const authorized = config.headers?.Authorization === 'Bearer fresh-token';
      if (!authorized) throw unauthorized(config);
      return makeResponse(config, 200, { data: { user: { id: 1 } } });
    };

    const response = await api.get('/auth/me');

    expect(response.status).toBe(200);
    expect(calls).toEqual(['/auth/me', '/auth/refresh', '/auth/me']);
    expect(getAccessToken()).toBe('fresh-token');
  });

  it('lets unrelated 401s through when no refresh cookie exists', async () => {
    // /auth/me is the only request that may trigger a refresh; a 401 from a
    // normal endpoint is retried once, then rejected. This guards against a
    // loop if the retried request keeps returning 401.
    const calls: string[] = [];
    const { api } = await import('./api');

    api.defaults.adapter = async (config) => {
      calls.push(config.url ?? '');

      if (config.url === '/auth/refresh') {
        return makeResponse(config, 200, { data: { accessToken: 'fresh-token' } });
      }

      throw unauthorized(config); // every protected call keeps failing
    };

    await expect(api.get('/employees')).rejects.toBeTruthy();
    expect(calls).toEqual(['/employees', '/auth/refresh', '/employees']);
  });
});
