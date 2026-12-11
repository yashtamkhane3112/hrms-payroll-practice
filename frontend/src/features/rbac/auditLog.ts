import type { PermissionAuditEntry } from './types';

// CONCEPT: Local audit trail for Permission Matrix saves
// What it does: Persists saved permission changes in localStorage so the
// Audit Logs section survives a page refresh. Entries are stored newest
// first. This is intentionally client-side only — the backend API has no
// audit endpoint (it only logs RBAC mutations to its own console), and this
// matrix must not change API contracts.
// Resetting unsaved edits never writes here; only a successfully saved
// change appends entries (one entry per changed permission).

export const PERMISSION_AUDIT_STORAGE_KEY = 'rbac-permission-audit-logs';

export function readPermissionAuditLogs(): PermissionAuditEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PERMISSION_AUDIT_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PermissionAuditEntry[]) : [];
  } catch {
    return [];
  }
}

export function appendPermissionAuditLogs(
  newEntries: PermissionAuditEntry[]
): PermissionAuditEntry[] {
  const merged = [...newEntries, ...readPermissionAuditLogs()];
  try {
    window.localStorage.setItem(PERMISSION_AUDIT_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Storage may be unavailable/full — the in-memory state still shows the
    // entries for this session.
  }
  return merged;
}
