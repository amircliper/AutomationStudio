import type { Settings } from '../core/settings/settings.ts';
import type { LogEntry } from '../core/logging/log.ts';
// Background is the only writer. Concrete adapters must commit before resolving.
export interface FoundationStore {
  getSettings(): Promise<Settings>;
  saveSettings(settings: Settings, event: LogEntry): Promise<void>;
  appendLog(event: LogEntry): Promise<void>;
  recentLogs(): Promise<LogEntry[]>;
}
