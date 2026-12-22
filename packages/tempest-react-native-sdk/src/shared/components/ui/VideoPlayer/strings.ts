import { isEnglishLocale } from '../../../../services/i18n/tempestLocale';

/** Same presets as the web SDK `DEFAULT_PLAYBACK_RATES`. */
export const DEFAULT_PLAYBACK_RATES: readonly number[] = [0.5, 0.75, 1, 1.25, 1.5, 2];

/**
 * Labels a rate the way a viewer reads it: `"1,5×"` in pt-BR, `"1.5×"` in English.
 *
 * @param rate - The multiplier.
 * @param locale - Which decimal separator to use: a point for `en`/`en-*`, a comma otherwise.
 * @returns The label.
 */
export function rateLabel(rate: number, locale: string): string {
  return `${String(rate).replace('.', isEnglishLocale(locale) ? '.' : ',')}×`;
}

/**
 * The rate after `current` in `rates`, wrapping around. A rate outside the
 * list restarts at the first preset.
 *
 * @param rates - The presets.
 * @param current - The active rate.
 * @returns The next rate.
 */
export function nextRate(rates: readonly number[], current: number): number {
  const index = rates.indexOf(current);
  return rates[(index + 1) % rates.length] ?? current;
}
