import { useMemo } from 'react';

import { SHARE_MESSAGES } from '../../../../services/i18n/messages/share';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';
import type { AppTheme } from '../../../../styles/theme';

import type { ButtonVariant } from '../Button';

/** Every share text, by the short name of its `tempest.share.*` key. */
export type ShareTexts = {
  whatsapp: string;
  native: string;
  copy: string;
  copied: string;
  manual: string;
  field: string;
};

/**
 * The share texts of `ShareButton` and `ShareActions`: each `labels` entry
 * wins, then the `tempest.share.*` catalog key (see `useTempestText`).
 *
 * @param locale - The component's raw `locale` prop.
 * @param labels - The component's `labels` overrides.
 * @returns Every share text.
 */
export function useShareTexts(locale: TempestLocale | undefined, labels: Partial<ShareTexts> | undefined): ShareTexts {
  const text = useTempestText(SHARE_MESSAGES, locale);
  return useMemo(
    () => ({
      whatsapp: labels?.whatsapp ?? text.t('tempest.share.whatsapp'),
      native: labels?.native ?? text.t('tempest.share.native'),
      copy: labels?.copy ?? text.t('tempest.share.copy'),
      copied: labels?.copied ?? text.t('tempest.share.copied'),
      manual: labels?.manual ?? text.t('tempest.share.manual'),
      field: labels?.field ?? text.t('tempest.share.field'),
    }),
    [text, labels]
  );
}

/**
 * Colour of an icon placed inside a `Button` of the given variant, matching
 * the label colour `Button` uses.
 *
 * @param theme - Active theme.
 * @param variant - Button variant.
 * @returns The icon colour.
 */
export function shareIconColor(theme: AppTheme, variant: ButtonVariant): string {
  if (variant === 'primary' || variant === 'danger') return theme.colors.accentText;
  if (variant === 'ghost') return theme.colors.accent;
  return theme.colors.text;
}
