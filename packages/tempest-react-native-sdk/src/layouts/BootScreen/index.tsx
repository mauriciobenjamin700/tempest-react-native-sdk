import { type StyleProp, View, type ViewStyle } from 'react-native';

import { BOOT_SCREEN_MESSAGES } from '../../services/i18n/messages/bootScreen';
import { type TempestLocale, useTempestText } from '../../services/i18n/useTempestText';
import { Spinner } from '../../shared/components/ui/Spinner';
import { useStyles } from '../../shared/hooks/useStyles';

import { createStyles } from './styles.module';

/** Props of {@link BootScreen}. */
export type BootScreenProps = {
  /** Accessible label of the loading indicator. Default: `tempest.bootScreen.label` ("Carregando"). */
  label?: string;
  /** Language of the built-in texts. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Style of the full-screen container. */
  style?: StyleProp<ViewStyle>;
  /** Test id of the full-screen container. */
  testID?: string;
};

/**
 * Themed full-screen placeholder rendered while the app boots (for example,
 * while user preferences are read from storage), instead of a blank page.
 *
 * On Android/iOS the native splash from `expo-splash-screen` normally covers
 * it: call `SplashScreen.preventAutoHideAsync()` at module scope in the root
 * `_layout.tsx` and `SplashScreen.hide()` once the app is ready, per the
 * SDK 58 docs. The web has no native splash, so there this screen is what
 * the user sees: the theme background with a centered {@link Spinner}.
 *
 * @example
 * if (!isHydrated) return <BootScreen />;
 */
export function BootScreen({
  label,
  locale,
  style,
  testID,
}: BootScreenProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(BOOT_SCREEN_MESSAGES, locale);

  return (
    <View testID={testID} style={[styles.container, style]}>
      <Spinner size="lg" label={label ?? text.t('tempest.bootScreen.label')} />
    </View>
  );
}
