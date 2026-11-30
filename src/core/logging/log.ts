// Deliberately structured, fixed vocabulary. No arbitrary payloads, URLs, input values or secrets.
export const LOG_MESSAGES = {
  FOUNDATION_READY: 'Foundation connection checked.',
  SETTINGS_UPDATED: 'Workspace settings saved.',
  REQUEST_FAILED: 'A workspace request failed.',
} as const;
export type LogEvent = keyof typeof LOG_MESSAGES;
export interface LogEntry { id: string; at: number; level: 'info' | 'error'; event: LogEvent }
export const LOG_RETENTION = 500;
export function isLogEntry(value: unknown): value is LogEntry {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === 'string' && typeof v.at === 'number' && Number.isFinite(v.at) && (v.level === 'info' || v.level === 'error') && typeof v.event === 'string' && Object.hasOwn(LOG_MESSAGES,v.event);
}
