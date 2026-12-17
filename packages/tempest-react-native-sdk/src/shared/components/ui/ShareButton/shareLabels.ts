import type { AppTheme } from '../../../../styles/theme';

import type { ButtonVariant } from '../Button';

/** Default share texts, the PT-BR strings of the web SDK `tempest.share.*`. */
export const SHARE_LABELS = {
  whatsapp: 'Compartilhar no WhatsApp',
  native: 'Compartilhar',
  copy: 'Copiar link',
  copied: 'Link copiado',
  manual: 'Toque e segure o link para copiar.',
  field: 'Link para compartilhar',
} as const;

/**
 * Colour of an icon placed inside a `Button` of the given variant, matching
 * the label colour `Button` uses.
 *
 * @param theme - Active theme.
 * @param variant - Button variant.
 * @returns The icon colour.
 */
export function shareIconColor(theme: AppTheme, variant: ButtonVariant): string {
  if (variant === 'primary') return theme.colors.accentText;
  if (variant === 'ghost') return theme.colors.accent;
  return theme.colors.text;
}
