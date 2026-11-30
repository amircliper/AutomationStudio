export const ERROR_MESSAGES = {
  FILE_NOT_SELECTED: 'Select a local file in the action inspector before running this step.',
  OCR_UNAVAILABLE: 'Local OCR is unavailable or returned invalid data.',
  INVALID_XLSX: 'The workbook is invalid, too large, or contains unsupported cells or formulas.',
  INVALID_PROJECT_PACKAGE: 'The project package is invalid, unsupported or exceeds safe limits.',
  PROJECT_NOT_FOUND: 'The requested project or revision was not found.',
  VISION_LIMIT: 'Image processing exceeded its safe resource budget. Reduce the search region or scale count.',
  IMAGE_NOT_FOUND: 'The image is no longer present.',
  IMAGE_AMBIGUOUS: 'Multiple image matches were found. Narrow the search region.',
  VISION_UNAVAILABLE: 'Image capture or processing is unavailable.',
  PICKER_BUSY: 'The picker or target tab is busy. Stop the active recording or run, or wait for the picker to expire.',
  PROJECT_CONFLICT: 'This project was changed elsewhere. Export your changes or reopen the latest version.',
  RECORDING_STATE: 'The recording is unavailable or not in the required state.',
  RECORDING_LIMIT: 'The draft reached its recording size limit. Review or export it before continuing.',
  RECORDING_UNSAFE_URL: 'Recording stopped because the page URL contains unsupported or potentially sensitive data.',
  RECORDING_ACCESS: 'Recording access is unavailable. Open the target page and start from the extension popup.',

  OUTCOME_UNKNOWN: 'A browser action may have taken effect. Inspect the page before starting another run.',
  BROWSER_UNAVAILABLE: 'The browser target is unavailable or debugger access was denied.',
  TARGET_NOT_FOUND: 'The target element was not found or is not actionable.',
  AMBIGUOUS_TARGET: 'More than one element matches the target.',
  WRONG_ORIGIN: 'The page origin does not match the recorded target.',
  UNSUPPORTED_TARGET: 'This target or browser action is not supported.',
  ACTION_TIMEOUT: 'The action timed out.',
  PROBE_UNAVAILABLE: 'The requested condition cannot be checked.',
  RUN_NOT_FOUND: 'The execution was not found.',
  RUN_STATE: 'The execution cannot perform this operation in its current state.',
  TAB_BUSY: 'This tab already belongs to an execution.',
  INVALID_WORKFLOW: 'The workflow or its data is invalid or unsupported.',
  VARIABLE_NOT_FOUND: 'A required variable is not defined.',
  EXPRESSION_TYPE: 'An expression received an incompatible value.',
  EXPRESSION_RANGE: 'An expression produced an invalid or out-of-range value.',
  ASSERTION_FAILED: 'The workflow assertion failed.',
  CALL_DEPTH_EXCEEDED: 'The workflow call depth limit was reached.',
  EXECUTION_LIMIT: 'The workflow execution safety limit was reached.',
  INVALID_REQUEST: 'The request is invalid or unsupported.',
  FORBIDDEN: 'This request is not allowed.',
  STORAGE_UNAVAILABLE: 'Local storage is unavailable. Try again.',
  MESSAGE_UNAVAILABLE: 'The extension background is unavailable. Try again.',
  INTERNAL_ERROR: 'An unexpected extension error occurred.',
} as const;
export type ErrorCode = keyof typeof ERROR_MESSAGES;
export interface ErrorInfo { code: ErrorCode; message: string }
export class AppError extends Error {
  constructor(public readonly code: ErrorCode) { super(ERROR_MESSAGES[code]); this.name = 'AppError'; }
}
export function toErrorInfo(error: unknown): ErrorInfo {
  const code = error instanceof AppError ? error.code : 'INTERNAL_ERROR';
  return { code, message: ERROR_MESSAGES[code] };
}
export function isErrorInfo(value: unknown): value is ErrorInfo {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return typeof v.code === 'string' && Object.hasOwn(ERROR_MESSAGES, v.code) && v.message === ERROR_MESSAGES[v.code as ErrorCode];
}
