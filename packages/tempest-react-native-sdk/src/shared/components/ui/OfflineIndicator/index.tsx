import { type ReactNode, useEffect } from 'react';
import {
  AccessibilityInfo,
  Platform,
  type StyleProp,
  StyleSheet,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { renderTextChildren, textOf } from '../../../utils/renderTextChildren';
import { OFFLINE_INDICATOR_MESSAGES } from '../../../../services/i18n/messages/offlineIndicator';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { LINE_ICONS, LineIcon } from '../internal/LineIcon';
import { useNetworkOnline } from '../internal/useNetworkOnline';
import { useOverlayInsets } from '../internal/useOverlayInsets';
import { createStyles } from './styles.module';
import { useOnlineFlash } from './useOnlineFlash';

export type OfflineIndicatorPosition = 'top' | 'bottom';

/**
 * Props of {@link OfflineIndicator}. Mirrors the web SDK `OfflineIndicatorProps`.
 *
 * Platform divergences: connectivity comes from `expo-network` (device
 * connection plus internet reachability) instead of `navigator.onLine`; HTML
 * div attributes become `ViewProps` and `className` becomes `style`; the bar is
 * `position: absolute` in its parent (no `position: fixed`), so mount it at
 * the screen root; `locale` is a native addition.
 */
export type OfflineIndicatorProps = Omit<ViewProps, 'style' | 'children'> & {
  /** Where to pin the bar. Default `"bottom"`. */
  position?: OfflineIndicatorPosition;
  /** Message shown while offline. Default: `tempest.offline.offline`. */
  offlineLabel?: ReactNode;
  /** Message flashed briefly when connectivity returns. Default: `tempest.offline.online`. */
  onlineLabel?: ReactNode;
  /** How long (ms) the "back online" flash stays. `0` hides it. Default `3000`. */
  onlineFlashMs?: number;
  /**
   * Replaces the bar's body (icon and label) whenever the bar shows: offline
   * and during the back-online flash. A string is wrapped in a `Text`; its
   * text is what iOS announces.
   */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
};

/**
 * Bar that appears while the device is offline and flashes a confirmation
 * when the connection returns. Renders an empty `role="status"` live region
 * while online so screen readers announce connectivity changes; on iOS it also
 * announces transitions via `AccessibilityInfo.announceForAccessibility`.
 *
 * @example
 * <OfflineIndicator position="top" />
 */
export function OfflineIndicator({
  position = 'bottom',
  offlineLabel: offlineProp,
  onlineLabel: onlineProp,
  onlineFlashMs = 3000,
  children,
  style,
  locale,
  ...rest
}: OfflineIndicatorProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(OFFLINE_INDICATOR_MESSAGES, locale);
  const offlineLabel = offlineProp ?? text.t('tempest.offline.offline');
  const onlineLabel = onlineProp ?? text.t('tempest.offline.online');
  const theme = useTheme();
  const insets = useOverlayInsets();
  const online = useNetworkOnline();
  const flash = useOnlineFlash(online, onlineFlashMs);
  const visible = !online || flash;
  const message = visible
    ? textOf(children ? children : online ? onlineLabel : offlineLabel)
    : undefined;

  useEffect(() => {
    if (Platform.OS === 'ios' && message) AccessibilityInfo.announceForAccessibility(message);
  }, [message]);

  const tone = online ? 'online' : 'offline';
  const color = online ? theme.colors.success : theme.colors.warning;
  const edge: ViewStyle = { [position]: Math.max(theme.spacing.xl, insets[position]) };

  return (
    <View
      role="status"
      aria-live="polite"
      accessibilityLiveRegion="polite"
      pointerEvents="box-none"
      style={[StyleSheet.absoluteFill, styles.region]}>
      {visible ? (
        <View {...rest} style={[styles.bar, styles[tone], edge, style]}>
          {children ? (
            renderTextChildren(children, styles.label)
          ) : (
            <>
              <LineIcon paths={online ? LINE_ICONS.wifi : LINE_ICONS.cloudOff} color={color} />
              {renderTextChildren(online ? onlineLabel : offlineLabel, [styles.label, { color }])}
            </>
          )}
        </View>
      ) : null}
    </View>
  );
}
