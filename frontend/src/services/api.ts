import axios from 'axios';

// CONCEPT: Token Storage (In-Memory)
// What it does: Holds the current access token in memory (not localStorage).
// Why we use it: More secure than localStorage - not accessible via XSS.
// Trade-off: Lost on page refresh (but refreshUser restores via /auth/me).
let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

// CONCEPT: Axios Instance with Base Configuration
// What it does: Creates a pre-configured axios instance for all API calls.
// Why we use it: Centralized config (baseURL, timeout, headers) instead of repeating everywhere.
// withCredentials: true - sends HttpOnly cookies (refresh token) with requests.
// Vite proxies '/api' to mock API server (see vite.config.ts).
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' }
});

// CONCEPT: Request Interceptor - Add Authorization Header
// What it does: Attaches Bearer token to every outgoing request if available.
// Why we use it: Mock API expects Authorization header for protected routes.
// This runs BEFORE the request is sent, ensuring token is included.
api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// CONCEPT: 401 Refresh Token Interceptor (Advanced Pattern)
// What it does: Automatically refreshes expired access token and retries failed requests.
// Why we use it: 
//   - Access tokens are short-lived (15 min) for security.
//   - Refresh token in HttpOnly cookie is long-lived (7 days).
//   - Instead of logging user out on 401, we transparently refresh and retry.
// 
// Flow:
// 1. Request fails with 401 (access token expired)
// 2. If not already refreshing, call /auth/refresh
// 3. Server validates HttpOnly refresh cookie, issues new access token
// 4. Retry original request with new token
// 5. If refresh fails, redirect to login

// State for coordinating multiple simultaneous 401s.
// Each waiter carries both outcomes: resolving on a fresh token and rejecting
// when the refresh fails. Rejecting is essential — otherwise every request
// queued behind a failed refresh would hang forever instead of surfacing the
// error / redirecting to login.
interface RefreshWaiter {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}
let isRefreshing = false;
let waiting: RefreshWaiter[] = [];

api.interceptors.response.use(
  // Success: pass through unchanged
  (response) => response,
  // Error: handle 401 with token refresh
  async (error) => {
    const { config, response } = error;
    // The refresh call itself must never enter the refresh flow. If it did,
    // a 401 on /auth/refresh would wait for the leader (itself) to finish —
    // a deadlock that leaves the app stuck on the loading spinner.
    const isRefreshRequest =
      typeof config?.url === 'string' && config.url.includes('/auth/refresh');

    // Only handle 401 Unauthorized, and only once per request (config._retry guard)
    if (response?.status === 401 && !config._retry && !isRefreshRequest) {
      config._retry = true; // Mark this request as retried

      if (!isRefreshing) {
        // First 401: we become the "leader" that calls refresh
        isRefreshing = true;
        try {
          // Call refresh endpoint - HttpOnly cookie sent automatically (withCredentials: true)
          const refreshResponse = await api.post('/auth/refresh');
          const newToken = refreshResponse.data.data?.accessToken;
          
          // Store new token for future requests
          setAccessToken(newToken);
          
          // Resolve all waiting requests with new token
          waiting.forEach(({ resolve }) => resolve(newToken));
          waiting = [];
          
          // Retry this request with new token
          config.headers.Authorization = `Bearer ${newToken}`;
          return api(config);
        } catch (refreshError) {
          // Refresh failed (cookie expired/invalid). Reject every queued
          // request so callers can render an error state, then redirect.
          setAccessToken(null);
          const pending = waiting;
          waiting = [];
          pending.forEach(({ reject }) => reject(refreshError));
          if (typeof window !== 'undefined') {
            window.location.href = '/login';
          }
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      }

      // Subsequent 401s while refreshing: wait for the leader's outcome.
      return new Promise((resolve, reject) => {
        waiting.push({
          resolve: (token) => {
            config.headers.Authorization = `Bearer ${token}`;
            resolve(api(config));
          },
          reject
        });
      });
    }

    // Non-401 errors (including a failed refresh call) pass through unchanged
    return Promise.reject(error);
  }
);

export default api;