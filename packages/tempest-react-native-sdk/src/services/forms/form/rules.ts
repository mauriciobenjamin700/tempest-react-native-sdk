import type { FieldError, FieldRules, FieldValues } from './types';

function limit<T>(rule: T | { value: T; message: string }): { value: T; message?: string } {
  return rule !== null && typeof rule === 'object' && 'value' in (rule as object)
    ? (rule as { value: T; message: string })
    : { value: rule as T };
}

function isEmptyValue(value: unknown): boolean {
  return value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0) || value === false;
}

/**
 * Runs the react-hook-form style rules of one field, in the same order:
 * `required`, length, range, `pattern`, then `validate`.
 *
 * @param value - The field value.
 * @param rules - The rules.
 * @param values - All form values, handed to `validate`.
 * @returns The first failing rule as a `FieldError`, or `undefined`.
 */
export async function runRules(
  value: unknown,
  rules: FieldRules,
  values: FieldValues
): Promise<FieldError | undefined> {
  if (rules.required && isEmptyValue(value)) {
    return { type: 'required', message: typeof rules.required === 'string' ? rules.required : undefined };
  }
  if (isEmptyValue(value) && value !== false) return undefined;
  const text = typeof value === 'string' ? value : undefined;
  if (rules.minLength !== undefined && text !== undefined) {
    const { value: min, message } = limit(rules.minLength);
    if (text.length < min) return { type: 'minLength', message };
  }
  if (rules.maxLength !== undefined && text !== undefined) {
    const { value: max, message } = limit(rules.maxLength);
    if (text.length > max) return { type: 'maxLength', message };
  }
  if (rules.min !== undefined) {
    const { value: min, message } = limit(rules.min);
    if (Number(value) < min) return { type: 'min', message };
  }
  if (rules.max !== undefined) {
    const { value: max, message } = limit(rules.max);
    if (Number(value) > max) return { type: 'max', message };
  }
  if (rules.pattern !== undefined && text !== undefined) {
    const { value: pattern, message } = limit(rules.pattern);
    if (!pattern.test(text)) return { type: 'pattern', message };
  }
  if (rules.validate) {
    const result = await rules.validate(value, values);
    if (result === false || typeof result === 'string') {
      return { type: 'validate', message: typeof result === 'string' ? result : undefined };
    }
  }
  return undefined;
}
