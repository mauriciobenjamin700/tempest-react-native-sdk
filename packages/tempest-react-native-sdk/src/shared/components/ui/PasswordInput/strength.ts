/** Password strength score from `0` (very weak) to `4` (excellent). */
export type PasswordStrength = 0 | 1 | 2 | 3 | 4;

/** Default PT-BR strength labels, ported from the web SDK pt-BR messages. */
export const DEFAULT_STRENGTH_LABELS = [
  'Muito fraca',
  'Fraca',
  'Razoável',
  'Forte',
  'Excelente',
] as const;

/** Default PT-BR toggle labels, ported from the web SDK pt-BR messages. */
export const DEFAULT_TOGGLE_LABELS = {
  show: 'Mostrar senha',
  hide: 'Esconder senha',
} as const;

/**
 * Heuristic password strength, identical to the web SDK
 * `estimatePasswordStrength`: one point each for length >= 8, length >= 12,
 * mixed case, digits and symbols, capped at 4.
 *
 * @param value - The password to score.
 * @returns The strength score (0–4).
 */
export function estimatePasswordStrength(value: string): PasswordStrength {
  if (!value) return 0;
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/[0-9]/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  return Math.min(4, score) as PasswordStrength;
}
