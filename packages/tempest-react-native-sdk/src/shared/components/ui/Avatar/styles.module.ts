import { StyleSheet } from 'react-native';

import type { AppTheme } from '../../../../styles/theme';

import type { AvatarStatus } from './index';

/**
 * Fill of the presence dot, as in the web SDK: success, muted text, danger.
 *
 * @param theme Active app theme.
 * @param status Presence.
 * @returns The dot color.
 */
export function statusColor(theme: AppTheme, status: AvatarStatus): string {
  if (status === 'online') return theme.colors.success;
  if (status === 'busy') return theme.colors.danger;
  return theme.colors.textMuted;
}

/**
 * Styles of `Avatar`. `xs` 24 and `xl` 80 are the web SDK diameters; `sm`,
 * `md` and `lg` keep the original native 32/44/64. The dot is 28% of the
 * avatar with a 2px ring in the background color, as on the web.
 *
 * @param theme Active app theme.
 * @returns The component style sheet.
 */
export function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    base: {
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.accentTint,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    size_xs: {
      width: 24,
      height: 24,
    },
    size_sm: {
      width: 32,
      height: 32,
    },
    size_md: {
      width: 44,
      height: 44,
    },
    size_lg: {
      width: 64,
      height: 64,
    },
    size_xl: {
      width: 80,
      height: 80,
    },
    statusWrap: {
      alignSelf: 'flex-start',
    },
    dot: {
      position: 'absolute',
      right: 0,
      bottom: 0,
      width: '28%',
      height: '28%',
      borderRadius: theme.radius.full,
      borderWidth: 2,
      borderColor: theme.colors.background,
    },
    image: {
      width: '100%',
      height: '100%',
    },
    initials: {
      color: theme.colors.accent,
      fontWeight: '700',
    },
    initials_xs: {
      fontSize: 10,
      lineHeight: 12,
    },
    initials_sm: {
      fontSize: 12,
      lineHeight: 16,
    },
    initials_md: {
      fontSize: 16,
      lineHeight: 20,
    },
    initials_lg: {
      fontSize: 22,
      lineHeight: 28,
    },
    initials_xl: {
      fontSize: 28,
      lineHeight: 34,
    },
  });
}
