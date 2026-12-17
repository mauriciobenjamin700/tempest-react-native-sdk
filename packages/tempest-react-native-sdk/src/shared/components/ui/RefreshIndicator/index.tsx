import { type ReactNode, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '../../../hooks/useTheme';

/**
 * Props of {@link RefreshIndicator}. Mirrors the web SDK `RefreshIndicatorProps`.
 *
 * Platform divergences: the gesture, threshold and spinner are the platform
 * `RefreshControl`, so `threshold` is accepted for parity but the OS decides
 * the pull distance; react-native-web renders `RefreshControl` as a no-op, so
 * on web the content scrolls without pull-to-refresh. `className` becomes
 * `style`, and the remaining `ScrollView` props pass through.
 */
export type RefreshIndicatorProps = Omit<ScrollViewProps, 'refreshControl' | 'style' | 'children'> & {
  /** Invoked when the user pulls and releases. May be async; the spinner stays until it settles. */
  onRefresh: () => void | Promise<void>;
  /** Content to scroll. */
  children: ReactNode;
  /** Accepted for parity with the web SDK; the OS defines the pull distance. */
  threshold?: number;
  /** When true, pull-to-refresh is inert. */
  disabled?: boolean;
  /** Accessible title of the spinner (iOS shows it under the spinner). Default `"Atualizando"`. */
  label?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Pull-to-refresh container built on `ScrollView` + `RefreshControl`, tinted
 * with the theme accent. `onRefresh` may return a promise: the spinner stays
 * until it settles, even when it rejects, and a pull while refreshing is
 * ignored.
 *
 * @example
 * <RefreshIndicator onRefresh={refetch}><OrderList /></RefreshIndicator>
 */
export function RefreshIndicator({
  onRefresh,
  children,
  disabled = false,
  label = 'Atualizando',
  style,
  ...rest
}: RefreshIndicatorProps) {
  const theme = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async (): Promise<void> => {
    if (disabled || refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <ScrollView
      {...rest}
      style={style}
      aria-busy={refreshing}
      refreshControl={
        disabled ? undefined : (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.accent}
            colors={[theme.colors.accent]}
            progressBackgroundColor={theme.colors.surface}
            title={refreshing ? label : undefined}
            titleColor={theme.colors.textSecondary}
            accessibilityLabel={label}
          />
        )
      }>
      {children}
    </ScrollView>
  );
}
