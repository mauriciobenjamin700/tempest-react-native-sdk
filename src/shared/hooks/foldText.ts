const COMBINING_MARKS = /[̀-ͯ]/g;

/**
 * Reduces text to what a PT-BR search compares: no diacritics, lowercase, so
 * "joao" finds "João" and "acao" finds "Ação". Internal to the hooks.
 *
 * Ported from the web SDK's `foldText`, with the combining-marks block
 * instead of `\p{Diacritic}` so it does not depend on Unicode property
 * escapes in the JS engine.
 *
 * @param text Any text.
 * @returns The folded text.
 */
export function foldText(text: string): string {
  return text.normalize('NFD').replace(COMBINING_MARKS, '').toLowerCase();
}
