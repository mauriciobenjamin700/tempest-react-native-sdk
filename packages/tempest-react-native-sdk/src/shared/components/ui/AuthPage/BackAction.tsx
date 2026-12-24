import { Pressable, type StyleProp, Text, type TextStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { navigateAuthHref, vetAuthHref } from '../AuthForm/AuthLinks';
import { AUTH_MESSAGES } from '../../../../services/i18n/messages/auth';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { createStyles } from './styles.module';
import type { AuthPageBackAction } from './types';

/**
 * The back action: navigates to a vetted route with Expo Router and/or calls
 * `onClick`. A rejected route with no `onClick` renders nothing.
 */
export function BackAction({
  back,
  locale,
  textStyle,
}: {
  back: string | AuthPageBackAction;
  locale: TempestLocale | undefined;
  textStyle: StyleProp<TextStyle>;
}) {
  const styles = useStyles(createStyles);
  const text = useTempestText(AUTH_MESSAGES, locale);
  const given: AuthPageBackAction = typeof back === 'string' ? { to: back } : back;
  const to = vetAuthHref(given.to);
  if (to === undefined && given.onClick === undefined) return null;
  const label = given.label ?? text.t('tempest.auth.back');
  return (
    <Pressable
      accessibilityRole={to !== undefined ? 'link' : 'button'}
      accessibilityLabel={label}
      onPress={() => {
        given.onClick?.();
        if (to !== undefined) navigateAuthHref(to);
      }}
      style={styles.back}>
      <Text style={textStyle} aria-hidden>
        ←
      </Text>
      <Text style={textStyle}>{label}</Text>
    </Pressable>
  );
}
