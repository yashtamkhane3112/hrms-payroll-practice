import axios from 'axios';

// CONCEPT: Centralized API error messages
// What it does: Extracts the human-readable message from the API's error
// envelope: { error: { code, message } }.
// Why we use it: Axios's own Error.message is "Request failed with status code
// 400" — useless to a user. The mock API (and the real API it simulates)
// supplies a specific message such as "Department has employees".
//
// The fallback is used when the request failed before a response arrived
// (offline, CORS, timeout) or the body did not follow the envelope.
interface ApiErrorEnvelope {
  error?: { message?: string };
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorEnvelope>(error)) {
    return error.response?.data?.error?.message ?? fallback;
  }
  // Non-Axios errors (e.g. a thrown Error from app code) are already readable.
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
