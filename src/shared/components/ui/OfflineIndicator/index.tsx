import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewProps, type ViewStyle } from 'react-native';

import { useStyles, useTheme } from '@/shared/hooks';
import { renderTextChildren } from '@/shared/utils';

import { LINE_ICONS, LineIcon } from '../internal/LineIcon';
import { useNetworkOnline } from '../internal/useNetworkOnline';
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
 * the screen root; label defaults are fixed PT-BR (no i18n catalog).
 */
export type OfflineIndicatorProps = Omit<ViewProps, 'style' | 'children'> & {
  /** Where to pin the bar. Default `"bottom"`. */
  position?: OfflineIndicatorPosition;
  /** Message shown while offline. */
  offlineLabel?: ReactNode;
  /** Message flashed briefly when connectivity returns. */
  onlineLabel?: ReactNode;
  /** How long (ms) the "back online" flash stays. `0` hides it. Default `3000`. */
  onlineFlashMs?: number;
  /** Override the offline body entirely (icon + label ignored). */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Bar that appears while the device is offline and flashes a confirmation
 * when the connection returns. Renders nothing while online, so it is safe
 * to mount unconditionally at the app root. A polite `role="status"` live
 * region announces the change.
 *
 * @example
 * <OfflineIndicator position="top" />
 */
export function OfflineIndicator({
  position = 'bottom',
  offlineLabel = 'Você está offline. As alterações serão sincronizadas ao reconectar.',
  onlineLabel = 'Conexão restabelecida.',
  onlineFlashMs = 3000,
  children,
  style,
  ...rest
}: OfflineIndicatorProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const online = useNetworkOnline();
  const flash = useOnlineFlash(online, onlineFlashMs);

  if (online && !flash) return null;

  const tone = online ? 'online' : 'offline';
  const color = online ? theme.colors.success : theme.colors.warning;

  return (
    <View
      role="status"
      aria-live="polite"
      accessibilityLiveRegion="polite"
      {...rest}
      style={[styles.bar, styles[position], styles[tone], style]}>
      {children ? (
        renderTextChildren(children, styles.label)
      ) : (
        <>
          <LineIcon paths={online ? LINE_ICONS.wifi : LINE_ICONS.cloudOff} color={color} />
          {renderTextChildren(online ? onlineLabel : offlineLabel, [styles.label, { color }])}
        </>
      )}
    </View>
  );
}
