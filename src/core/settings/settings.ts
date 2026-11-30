import { parseShortcut, type WorkflowShortcut } from '../control/shortcut.ts';
import { AppError } from '../errors/app-error.ts';
export type Theme = 'system' | 'light' | 'dark';
export type PerformanceMode = 'power-saving' | 'balanced' | 'high-performance';
export interface Settings { theme: Theme; performanceMode: PerformanceMode; maxConcurrentRuns: number; maxVisionTasks: number; shortcut?:WorkflowShortcut }
export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({ theme: 'system', performanceMode: 'balanced', maxConcurrentRuns: 5, maxVisionTasks: 2 });
export function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null && !Array.isArray(value); }
export function isPositiveInteger(value: unknown): value is number { return typeof value === 'number' && Number.isSafeInteger(value) && value > 0; }
export function parseSettings(value: unknown): Settings {
  if (!isRecord(value) || Object.keys(value).some(k=>!['theme','performanceMode','maxConcurrentRuns','maxVisionTasks','shortcut'].includes(k))) throw new AppError('INVALID_REQUEST');
  const { theme, performanceMode, maxConcurrentRuns, maxVisionTasks } = value;
  if ((theme !== 'system' && theme !== 'light' && theme !== 'dark') ||
      (performanceMode !== 'power-saving' && performanceMode !== 'balanced' && performanceMode !== 'high-performance') ||
      !isPositiveInteger(maxConcurrentRuns) || !isPositiveInteger(maxVisionTasks)) throw new AppError('INVALID_REQUEST');
  try{return {theme, performanceMode, maxConcurrentRuns, maxVisionTasks,...(value.shortcut===undefined?{}:{shortcut:parseShortcut(value.shortcut)})};}catch{throw new AppError('INVALID_REQUEST');}
}
