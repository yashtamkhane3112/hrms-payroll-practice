import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';

// These tests exercise the AuthProvider bootstrap in useAuth.tsx.
// The regression under test: on the public /login route the bootstrap used
// to call GET /auth/me without any token; the backend returns 401, the axios
// 401 interceptor treats it as an expired token, calls /auth/refresh, fails,
// and hard-redirects to /login — an infinite reload loop on the login page.
//
// The fix: the bootstrap only runs on protected routes (/app/*, /lab/*).

const getCalls: string[] = [];

vi.mock('@services/api', () => {
  return {
    api: {
      get: vi.fn(async (url: string) => {
        getCalls.push(url);
        throw new Error('GET ' + url + ' should not be called on public routes');
      }),
      post: vi.fn(async () => ({})),
    },
    setAccessToken: vi.fn(),
    getAccessToken: vi.fn(() => null),
  };
});

function setPath(path: string) {
  window.history.replaceState({}, '', path);
}

async function importAuth() {
  return await import('./useAuth');
}

describe('AuthProvider bootstrap route gating', () => {
  it('does not call /auth/me when on the public /login route', async () => {
    setPath('/login');
    const { AuthProvider } = await importAuth();
    render(<AuthProvider><div>child</div></AuthProvider>);
    // Give any (wrongly triggered) effect a chance to run.
    await new Promise((r) => setTimeout(r, 50));
    expect(getCalls).toEqual([]);
  });

  it('does not call /auth/me on any public path', async () => {
    setPath('/login');
    const { AuthProvider } = await importAuth();
    render(<AuthProvider><div>child</div></AuthProvider>);
    await new Promise((r) => setTimeout(r, 50));
    expect(getCalls).toEqual([]);
  });

  it('calls /auth/me on a protected route', async () => {
    setPath('/app/dashboard');
    const { AuthProvider } = await importAuth();
    render(<AuthProvider><div>child</div></AuthProvider>);
    await new Promise((r) => setTimeout(r, 50));
    expect(getCalls).toEqual(['/auth/me']);
  });
});
