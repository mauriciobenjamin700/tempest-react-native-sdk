import { type ReactNode, useContext } from 'react';
import { Text, View, type ViewProps } from 'react-native';
import { type Edge, SafeAreaView } from 'react-native-safe-area-context';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { renderTextChildren } from '../../../utils/renderTextChildren';
import type { TempestLocale } from '../../../../services/i18n/useTempestText';

import { MainLandmarkContext } from '../AppShell/landmark';
import { themedTextWrap } from '../internal/themedTextWrap';
import { AppBarLeading } from './AppBarLeading';
import { createStyles, getAppBarToneColors } from './styles.module';
import { useSideBalance } from './useSideBalance';

export type AppBarTone = 'surface' | 'primary' | 'inverse' | 'transparent';

/**
 * Props of {@link AppBar}. Same slots and switches as the web SDK.
 *
 * Platform divergences:
 * - `onBack` has no default on native (there is no history to pop and the bar
 *   is not coupled to Expo Router): pass `router.back` or your navigator's
 *   `goBack`. Without it, `showBack` renders no back button on Android/iOS
 *   rather than a dead control. On web it defaults to
 *   `window.history.back()`, like the web SDK.
 * - `sticky` is accepted for parity but has no effect: render the bar outside
 *   the `ScrollView` and it stays on top.
 * - `tone="inverse"` swaps the theme `text`/`background` tokens; components
 *   in `actions` keep the page theme.
 * - `safeArea` pads `['top', 'left', 'right']` through
 *   `react-native-safe-area-context`, or only `['top']` inside `AppShell`
 *   where the shell already accounts for horizontal edges.
 * - The back button is 40dp with a 4dp `hitSlop`, a 48dp touch target.
 * - Plain-string `leading` and `actions` are wrapped in the theme's body
 *   text; `brand` keeps its width next to the title and stays on one line.
 */
export type AppBarProps = Omit<ViewProps, 'children'> & {
  title?: ReactNode;
  leading?: ReactNode;
  showBack?: boolean;
  onBack?: () => void;
  /** Accessible name of the back button; wins over the catalog. Default: `tempest.appBar.back`. */
  backLabel?: string;
  backIcon?: ReactNode;
  brand?: ReactNode;
  actions?: ReactNode;
  centered?: boolean;
  sticky?: boolean;
  tone?: AppBarTone;
  bordered?: boolean;
  safeArea?: boolean;
  /** Language of the built-in labels (native addition). Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
};

/**
 * Mobile top app bar: leading (back button / brand), title and trailing
 * actions, with safe-area padding out of the box. The title is announced as a
 * level-1 header and as a polite live region on Android and web (iOS has no
 * live-region equivalent), so a changed title is read out.
 *
 * @example
 * <AppBar title="Perfil" showBack onBack={router.back} actions={<Button label="Salvar" />} />
 */
export function AppBar({
  title,
  leading,
  showBack = false,
  onBack,
  backLabel,
  backIcon,
  brand,
  actions,
  centered = false,
  sticky: _sticky,
  tone = 'surface',
  bordered = true,
  safeArea = true,
  locale,
  style,
  ...props
}: AppBarProps) {
  const styles = useStyles(createStyles);
  const colors = getAppBarToneColors(useTheme())[tone];
  const inShell = useContext(MainLandmarkContext);
  const hasTitle = title != null && title !== '';
  const balance = centered && hasTitle;
  const { leadingPad, actionsPad, onLeadingLayout, onActionsLayout } = useSideBalance();
  const headingProps = { 'aria-level': 1 };
  const Root = safeArea ? SafeAreaView : View;
  const edges: Edge[] = inShell ? ['top'] : ['top', 'left', 'right'];

  const leadingNode = (
    <AppBarLeading
      leading={leading}
      showBack={showBack}
      onBack={onBack}
      backLabel={backLabel}
      locale={locale}
      backIcon={backIcon}
      brand={brand}
      hasTitle={hasTitle}
      inkColor={colors.ink}
      styles={styles}
    />
  );
  const actionsNode = renderTextChildren(actions, themedTextWrap);

  return (
    <Root
      role="banner"
      edges={safeArea ? edges : undefined}
      style={[{ backgroundColor: colors.background }, bordered && styles.bordered, style]}
      {...props}>
      <View style={styles.bar}>
        {balance ? (
          <View style={[styles.leading, styles.sideCentered, { paddingEnd: leadingPad }]}>
            <View style={styles.leading} onLayout={onLeadingLayout}>
              {leadingNode}
            </View>
          </View>
        ) : (
          <View style={[styles.leading, !hasTitle && styles.leadingShrink]}>{leadingNode}</View>
        )}
        {hasTitle
          ? renderTextChildren(title, (text) => (
              <Text
                accessibilityRole="header"
                accessibilityLiveRegion="polite"
                numberOfLines={1}
                style={[styles.title, centered ? styles.titleCentered : styles.titleFill, { color: colors.ink }]}
                {...headingProps}>
                {text}
              </Text>
            ))
          : null}
        {balance ? (
          <View style={[styles.actions, styles.sideCentered, { paddingStart: actionsPad }]}>
            <View style={styles.actions} onLayout={onActionsLayout}>
              {actionsNode}
            </View>
          </View>
        ) : (
          <View style={[styles.actions, !hasTitle && styles.actionsFill]}>{actionsNode}</View>
        )}
      </View>
    </Root>
  );
}
