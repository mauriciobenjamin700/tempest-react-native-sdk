export const VIDEO_PLAYER_STRINGS = {
  'pt-BR': {
    play: 'Tocar',
    pause: 'Pausar',
    seek: 'Posição',
    mute: 'Silenciar',
    unmute: 'Ativar som',
    rate: 'Velocidade',
    enterFullscreen: 'Tela cheia',
  },
  en: {
    play: 'Play',
    pause: 'Pause',
    seek: 'Seek',
    mute: 'Mute',
    unmute: 'Unmute',
    rate: 'Speed',
    enterFullscreen: 'Full screen',
  },
} as const;

/** Same presets as the web SDK `DEFAULT_PLAYBACK_RATES`. */
export const DEFAULT_PLAYBACK_RATES: readonly number[] = [0.5, 0.75, 1, 1.25, 1.5, 2];

/**
 * Labels a rate the way a viewer reads it: `"1,5×"` in pt-BR, `"1.5×"` in English.
 *
 * @param rate - The multiplier.
 * @param locale - Which decimal separator to use.
 * @returns The label.
 */
export function rateLabel(rate: number, locale: 'pt-BR' | 'en'): string {
  return `${String(rate).replace('.', locale === 'en' ? '.' : ',')}×`;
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
