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
 * Validates a Brazilian CNPJ with the standard check-digit algorithm. Accepts
 * masked or raw input and rejects all-equal digits.
 *
 * @param value - The CNPJ, masked or not.
 * @returns Whether the check digits match.
 */
export function validateCNPJ(value: string): boolean {
  const digits = onlyDigits(value);
  if (digits.length !== 14 || /^(\d)\1+$/.test(digits)) return false;
  const numbers = digits.split('').map(Number);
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
 *
 * @param value - The CNPJ, masked or not.
 * @returns The masked CNPJ.
 */
export function formatCNPJ(value: string): string {
  return onlyDigits(value)
    .slice(0, 14)
    .replace(/(\d{2})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

/**
 * Strips any mask and returns only the digits. Same as the web SDK `unmask`.
 *
 * @param value - Any masked string.
 * @returns The digits.
 */
export function unmask(value: string): string {
  return onlyDigits(value);
}
