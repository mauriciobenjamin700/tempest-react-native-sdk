import type { ReactNode } from 'react';
import { View } from 'react-native';

import { ThemedText } from '../../shared/components/ui/ThemedText';
import { useStyles } from '../../shared/hooks/useStyles';
import { useTheme } from '../../shared/hooks/useTheme';

import { assertIOS } from '../internal/assertIOS';
import {
  interactiveDismissDisabled,
  preferredColorScheme,
  presentationDetents,
  presentationDragIndicator,
  RNHostView,
  SwiftBottomSheet,
  SwiftGroup,
} from '../internal/swiftUI';
import { ThemedHost } from '../internal/ThemedHost';
import { type NativeSheetDetent, normalizeDetents, resolveSelectedDetent } from './detents';
import { createStyles } from './styles.module';

/** Visibility of the system grabber at the top of the sheet. */
export type NativeSheetDragIndicator = 'automatic' | 'visible' | 'hidden';

/**
 * Props of the iOS {@link NativeSheet}. Aligned with the root `BottomSheet`
 * (`visible`, `onClose`, `title`, `subtitle`, `headerRight`, `footer`,
 * `children`), plus the SwiftUI presentation options.
 *
 * Platform divergences from `BottomSheet`: there is no close button
 * (`closeIcon`), since the native sheet closes by swipe or by the app setting
 * `visible` to `false`; `maxHeight` is replaced by `detents`; `scrollable` is
 * dropped, put a `ScrollView`/`FlatList` in `children` and size the sheet with
 * detents instead.
 */
export type NativeSheetProps = {
  visible: boolean;
  /** Called when the user dismisses the sheet (swipe down, tap outside). */
  onClose: () => void;
  title?: string;
  subtitle?: string;
  headerRight?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  /** Heights the sheet snaps to. Invalid entries are dropped. Default `['medium', 'large']`. */
  detents?: NativeSheetDetent[];
  /** Current detent for the controlled mode. Ignored when not in `detents`. */
  selectedDetent?: NativeSheetDetent;
  /** Called when the user drags the sheet to another detent. */
  onDetentChange?: (detent: NativeSheetDetent) => void;
  /** Default `visible`. */
  dragIndicator?: NativeSheetDragIndicator;
  /** Sizes the sheet to its content instead of `detents`. Default `false`. */
  fitToContents?: boolean;
  /** When `false`, swipe-to-dismiss is disabled. Default `true`. */
  dismissible?: boolean;
  /** Called after the dismiss animation finished and the content unmounted. */
  onDismissed?: () => void;
};

/**
 * Native iOS sheet (SwiftUI `.sheet` through `@expo/ui`'s `BottomSheet`) with
 * presentation detents, the system grabber, swipe-to-dismiss and the native
 * spring physics. Children are React Native views hosted in the sheet. Use the
 * root `BottomSheet` when the same sheet is needed on every platform.
 *
 * The sheet follows the app theme through `preferredColorScheme`, since
 * `Host`'s `colorScheme` does not reach the presentation background.
 *
 * iOS-only (`tempest-react-native-sdk/ios`): throws in `__DEV__` and renders
 * `null` in production on other platforms.
 *
 * @param props - {@link NativeSheetProps}.
 * @returns The sheet host, or `null` off iOS in production.
 */
export function NativeSheet({
  visible,
  onClose,
  title,
  subtitle,
  headerRight,
  footer,
  children,
  detents,
  selectedDetent,
  onDetentChange,
  dragIndicator = 'visible',
  fitToContents = false,
  dismissible = true,
  onDismissed,
}: NativeSheetProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  if (!assertIOS('NativeSheet')) {
    return null;
  }
  const presented = normalizeDetents(detents);
  const modifiers = [
    preferredColorScheme(theme.mode),
    presentationDragIndicator(dragIndicator),
    interactiveDismissDisabled(!dismissible),
  ];
  if (!fitToContents) {
    modifiers.push(
      presentationDetents(presented, {
        selection: resolveSelectedDetent(selectedDetent, presented),
        onSelectionChange: onDetentChange,
      })
    );
  }
  const hasHeader = Boolean(title || subtitle || headerRight);

  return (
    <ThemedHost matchContents>
      <SwiftBottomSheet
        isPresented={visible}
        onIsPresentedChange={(next) => {
          if (!next && visible) {
            onClose();
          }
        }}
        onDismiss={onDismissed}
        fitToContents={fitToContents}>
        <SwiftGroup modifiers={modifiers}>
          <RNHostView matchContents={fitToContents}>
            <View style={[styles.content, !fitToContents && styles.fill]}>
              {hasHeader ? (
                <View style={styles.headerRow}>
                  <View style={styles.headerText}>
                    {title ? <ThemedText type="heading">{title}</ThemedText> : null}
                    {subtitle ? (
                      <ThemedText type="caption" themeColor="textSecondary">
                        {subtitle}
                      </ThemedText>
                    ) : null}
                  </View>
                  {headerRight}
                </View>
              ) : null}
              <View style={!fitToContents && styles.fill}>{children}</View>
              {footer}
            </View>
          </RNHostView>
        </SwiftGroup>
      </SwiftBottomSheet>
    </ThemedHost>
  );
}
