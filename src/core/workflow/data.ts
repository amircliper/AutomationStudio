import { AppError } from '../errors/app-error.ts';
import type { Value } from './model.ts';
export function invalid(): never { throw new AppError('INVALID_WORKFLOW'); }
const unsafeKeys = new Set(['__proto__', 'prototype', 'constructor']);
// Import/runtime value budgets protect against malformed and resource-exhausting data.
export function copyValue(raw: unknown): Value {
  let nodes = 0, chars = 0;
  const active = new Set<object>();
  function copy(value: unknown, depth: number): Value {
    if (++nodes > 100_000 || depth > 80) invalid();
    if (value === null || typeof value === 'boolean') return value;
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string') { chars += value.length; if (chars > 2_000_000) invalid(); return value; }
    if (!value || typeof value !== 'object' || active.has(value)) return invalid();
    active.add(value);
    try {
      if (Array.isArray(value)) {
        if (value.length > 100_000 || Reflect.ownKeys(value).length !== value.length + 1) invalid();
        const result: Value[] = [];
        for (let i=0;i<value.length;i++) {
          const descriptor = Object.getOwnPropertyDescriptor(value, String(i));
          if (!descriptor || !('value' in descriptor)) invalid();
          result.push(copy(descriptor.value, depth+1));
        }
        return result;
      }
      const proto = Object.getPrototypeOf(value);
      if (proto !== Object.prototype && proto !== null) invalid();
      const result: Record<string, Value> = Object.create(null);
      for (const key of Reflect.ownKeys(value)) {
        if (typeof key !== 'string' || unsafeKeys.has(key)) invalid();
        const descriptor = Object.getOwnPropertyDescriptor(value, key);
        if (!descriptor?.enumerable || !('value' in descriptor)) invalid();
        chars += key.length; if (chars > 2_000_000) invalid();
        result[key] = copy(descriptor.value, depth+1);
      }
      return result;
    } finally { active.delete(value); }
  }
  return copy(raw, 0);
}
export function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid();
  return value as Record<string, unknown>;
}
export function fields(value: unknown, required: readonly string[], optional: readonly string[] = []): Record<string, unknown> {
  const v=record(value);
  if (required.some(k=>!Object.hasOwn(v,k)) || Object.keys(v).some(k=>!required.includes(k)&&!optional.includes(k))) invalid();
  return v;
}
export function list(value: unknown, max=10_000): unknown[] { if (!Array.isArray(value)||value.length>max) return invalid(); return value; }
export function text(value: unknown, max=200, allowEmpty=false): string { if(typeof value!=='string'||value.length>max||(!allowEmpty&&!value.trim()))return invalid();return value; }
export function identifier(value: unknown): string { const s=text(value,128); if(!/^[A-Za-z0-9][A-Za-z0-9_.:-]*$/.test(s)||unsafeKeys.has(s))invalid();return s; }
export function variableName(value: unknown): string { const s=text(value,128); if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(s)||unsafeKeys.has(s))invalid();return s; }
export function integer(value: unknown, min=0): number { if(typeof value!=='number'||!Number.isSafeInteger(value)||value<min)return invalid();return value; }
export function bool(value: unknown): boolean { if(typeof value!=='boolean')return invalid();return value; }
export function oneOf<T extends string>(value: unknown, options: readonly T[]): T { for(const option of options)if(value===option)return option;return invalid(); }
export function unique<T>(values: readonly T[]): void { if(new Set(values).size!==values.length)invalid(); }
