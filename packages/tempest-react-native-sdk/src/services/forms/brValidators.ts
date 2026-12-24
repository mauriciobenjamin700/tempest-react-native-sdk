import { formatCep, onlyDigits } from '../../shared/utils/masks';

/**
 * Validates a Brazilian CPF with the standard check-digit algorithm. Accepts
 * masked or raw input and rejects all-equal digits (`111.111.111-11`).
 *
 * @param value - The CPF, masked or not.
 * @returns Whether the check digits match.
 */
export function validateCPF(value: string): boolean {
  const digits = onlyDigits(value);
  if (digits.length !== 11 || /^(\d)\1+$/.test(digits)) return false;
  const numbers = digits.split('').map(Number);
  const checkAt = (length: number): number => {
    let sum = 0;
    for (let i = 0; i < length; i++) sum += numbers[i] * (length + 1 - i);
    const check = (sum * 10) % 11;
    return check === 10 ? 0 : check;
  };
  return checkAt(9) === numbers[9] && checkAt(10) === numbers[10];
}

const CNPJ_WEIGHTS = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

/**
 * Shape of a bare CNPJ: 12 alphanumeric characters (root and branch) followed
 * by 2 numeric check digits, as defined by IN RFB 2.229/2024.
 */
const CNPJ_SHAPE = /^[0-9A-Z]{12}[0-9]{2}$/;

/**
 * Keeps only the characters a CNPJ can hold, upper-cased.
 *
 * @param value - The CNPJ, masked or not, in any case.
 * @returns The bare upper-case alphanumeric characters.
 */
function bareCNPJ(value: string): string {
  return value.toUpperCase().replace(/[^0-9A-Z]/g, '');
}

/**
 * Validates a Brazilian CNPJ, numeric or alphanumeric (IN RFB 2.229/2024, in
 * effect since July 2026). The first 12 characters may be `0-9`/`A-Z`; the
 * last 2 are numeric check digits computed with the usual weights and mod 11,
 * each character being worth its ASCII code minus 48 (so digits keep their
 * value and a numeric CNPJ validates exactly as before). Accepts masked or raw
 * input, case-insensitively, and rejects all-equal characters.
 *
 * @example
 * validateCNPJ('11.222.333/0001-81'); // true
 * validateCNPJ('12.ABC.345/01DE-35'); // true
 *
 * @param value - The CNPJ, masked or not.
 * @returns Whether the check digits match.
 */
export function validateCNPJ(value: string): boolean {
  const chars = bareCNPJ(value);
  if (!CNPJ_SHAPE.test(chars) || /^(.)\1+$/.test(chars)) return false;
  const numbers = chars.split('').map((char) => char.charCodeAt(0) - 48);
  const checkAt = (length: number): number => {
    const weights = CNPJ_WEIGHTS.slice(CNPJ_WEIGHTS.length - length);
    let sum = 0;
    for (let i = 0; i < length; i++) sum += numbers[i] * weights[i];
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };
  return checkAt(12) === numbers[12] && checkAt(13) === numbers[13];
}

/**
 * Formats a CEP as `00000-000`. Same name as the web SDK; delegates to the
 * shared `formatCep` mask so typing and display stay identical.
 *
 * @param value - The CEP, masked or not.
 * @returns The masked CEP (partial input is masked progressively).
 */
export function formatCEP(value: string): string {
  return formatCep(value);
}

/**
 * Formats a CNPJ as `00.000.000/0000-00`, progressively for partial input.
 * Letters of an alphanumeric CNPJ are kept and upper-cased
 * (`12.ABC.345/01DE-35`).
 *
 * @param value - The CNPJ, masked or not.
 * @returns The masked CNPJ.
 */
export function formatCNPJ(value: string): string {
  return bareCNPJ(value)
    .slice(0, 14)
    .replace(/(\w{2})(\w)/, '$1.$2')
    .replace(/(\w{3})(\w)/, '$1.$2')
    .replace(/(\w{3})(\w)/, '$1/$2')
    .replace(/(\w{4})(\w)/, '$1-$2');
}

/**
 * Strips any mask and returns the bare characters: digits, plus the letters
 * of an alphanumeric CNPJ, upper-cased. For CPF, CEP and phone masks this is
 * the digits, as in the web SDK `unmask`.
 *
 * @param value - Any masked string.
 * @returns The digits and upper-case letters.
 */
export function unmask(value: string): string {
  return bareCNPJ(value);
}
