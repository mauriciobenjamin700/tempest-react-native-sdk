import type { ReactNode } from 'react';
import { Platform, Pressable, Text, View, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useStyles, useTheme } from '@/shared/hooks';
import { renderTextChildren } from '@/shared/utils';

import { BackIcon } from './BackIcon';
import { createStyles, getAppBarToneColors } from './styles.module';

export type AppBarTone = 'surface' | 'primary' | 'inverse' | 'transparent';

/**
 * Props of {@link AppBar}. Same slots and switches as the web SDK.
 *
 * Platform divergences:
 * - `onBack` has no default on native (there is no history to pop and the bar
 *   is not coupled to Expo Router): pass `router.back` or your navigator's
 *   `goBack`. On web it defaults to `window.history.back()`, like the web SDK.
 * - `backLabel` defaults to the PT-BR "Voltar" (the native SDK has no i18n
 *   catalog).
 * - `sticky` is accepted for parity but has no effect: render the bar outside
 *   the `ScrollView` and it stays on top.
 * - `tone="inverse"` swaps the theme `text`/`background` tokens; components
 *   in `actions` keep the page theme.
 * - `safeArea` pads the top inset through `react-native-safe-area-context`.
 */
export type AppBarProps = Omit<ViewProps, 'children'> & {
  title?: ReactNode;
  leading?: ReactNode;
  showBack?: boolean;
  onBack?: () => void;
  backLabel?: string;
  backIcon?: ReactNode;
  brand?: ReactNode;
  actions?: ReactNode;
  centered?: boolean;
  sticky?: boolean;
  tone?: AppBarTone;
  bordered?: boolean;
  safeArea?: boolean;
};

function defaultBack(): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.history.back();
  }
}

/**
 * Mobile top app bar: leading (back button / brand), title and trailing
 * actions, with safe-area padding out of the box. The title is announced as a
 * level-1 header and as a polite live region, so a changed title is read out.
 *
 * @example
 * <AppBar title="Perfil" showBack onBack={router.back} actions={<Button label="Salvar" />} />
 */
export function AppBar({
  title,
  leading,
  showBack = false,
  onBack,
  backLabel = 'Voltar',
  backIcon,
  brand,
  actions,
  centered = false,
  sticky: _sticky,
  tone = 'surface',
  bordered = true,
  safeArea = true,
  style,
  ...props
}: AppBarProps) {
  const styles = useStyles(createStyles);
  const colors = getAppBarToneColors(useTheme())[tone];
  const leadingContent = leading ?? (
    <>
      {showBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          onPress={onBack ?? defaultBack}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
          {backIcon ?? <BackIcon color={colors.ink} />}
        </Pressable>
      ) : null}
      {brand ? renderTextChildren(brand, [styles.title, { color: colors.ink }]) : null}
    </>
  );
  const hasTitle = title != null && title !== '';
  const headingProps = { 'aria-level': 1 };
  const Root = safeArea ? SafeAreaView : View;

  return (
    <Root
      role="banner"
      edges={safeArea ? ['top'] : undefined}
      style={[{ backgroundColor: colors.background }, bordered && styles.bordered, style]}
      {...props}>
      <View style={styles.bar}>
        <View style={[styles.leading, centered && styles.side]}>{leadingContent}</View>
        {hasTitle
          ? renderTextChildren(title, (text) => (
              <Text
                accessibilityRole="header"
                accessibilityLiveRegion="polite"
                numberOfLines={1}
                style={[styles.title, centered && styles.titleCentered, { color: colors.ink }]}
                {...headingProps}>
                {text}
              </Text>
            ))
          : null}
        <View style={[styles.actions, (centered || !hasTitle) && styles.side]}>{actions}</View>
      </View>
    </Root>
  );
}
