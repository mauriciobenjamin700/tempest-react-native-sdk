import { formatCents } from '@/services/utils';

const SAFE_INTEGER_DIGITS = String(Number.MAX_SAFE_INTEGER).length;

/**
 * Reads the digits of a masked money field as integer cents, bank-app style:
 * every digit is a cent position, everything else is ignored. No digit (or
 * only zeros) is `null`. A digit that would pass `maxCents` is dropped from
 * the end.
 *
 * @param text - What the input holds after the edit.
 * @param maxCents - Largest amount accepted. Default `Number.MAX_SAFE_INTEGER`.
 * @returns The amount in cents, or `null`.
 * @throws {RangeError} When `maxCents` is negative or `NaN`.
 */
export function centsFromDigits(text: string, maxCents: number = Number.MAX_SAFE_INTEGER): number | null {
  if (!(maxCents >= 0)) throw new RangeError(`maxCents must be a non-negative number, got ${maxCents}`);
  const ceiling = Math.min(Math.floor(maxCents), Number.MAX_SAFE_INTEGER);
  let digits = text.replace(/\D/g, '').replace(/^0+/, '').slice(0, SAFE_INTEGER_DIGITS);
  while (digits !== '' && Number(digits) > ceiling) digits = digits.slice(0, -1);
  return digits === '' ? null : Number(digits);
}

/** Options of `useMoneyMask`. */
export interface UseMoneyMaskOptions {
  /** Amount in integer cents; `null`/`undefined` renders an empty field. */
  value: number | null | undefined;
  /** Receives the new amount in cents, or `null` once every digit is gone. */
  onChange: (cents: number | null) => void;
  maxCents?: number;
  /** ISO 4217 code. Default `"BRL"`. */
  currency?: string;
  /** BCP 47 locale. Default `"pt-BR"`. */
  locale?: string;
}

/**
 * Props to spread on a `TextInput`. Divergence from the web SDK (which returns
 * DOM `onChange`/`onFocus`/`onClick`/`onSelect` handlers): the caret is pinned
 * at the end with the controlled `selection` prop, and changes arrive through
 * `onChangeText`.
 */
export interface MoneyMaskInputProps {
  inputMode: 'numeric';
  keyboardType: 'number-pad';
  value: string;
  selection: { start: number; end: number };
  onChangeText: (text: string) => void;
}

/**
 * Bank-app money mask: digits enter from the right as cents (`1` ->
 * `R$ 0,01`), Backspace removes the last digit, a paste keeps only digits,
 * and an emptied field reports `null`.
 *
 * @param options - Amount, change handler, ceiling, currency and locale.
 * @returns Props to spread on a `TextInput` or the SDK `Input`.
 */
export function useMoneyMask({
  value,
  onChange,
  maxCents,
  currency = 'BRL',
  locale = 'pt-BR',
}: UseMoneyMaskOptions): MoneyMaskInputProps {
  const text = formatCents(value, { currency, locale, fallback: '' });
  return {
    inputMode: 'numeric',
    keyboardType: 'number-pad',
    value: text,
    selection: { start: text.length, end: text.length },
    onChangeText: (next) => onChange(centsFromDigits(next, maxCents)),
  };
}
