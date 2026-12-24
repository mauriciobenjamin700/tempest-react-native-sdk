import { useSyncExternalStore } from 'react';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';

import { PickerPortal } from '../internal/picker/PickerPortal';
import type { ToastEntry, ToastPosition } from './context';
import { toastStackPosition } from './position';
import { createStyles } from './styles.module';
import { ToastItem } from './ToastItem';

const emptySubscribe = () => () => undefined;
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/** Props of {@link ToastStack}. */
export type ToastStackProps = {
  toasts: ToastEntry[];
  position: ToastPosition;
  /** Provider default for the left accent, overridable per toast. */
  showAccentBorder: boolean;
  onDismiss: (id: string) => void;
};

/**
 * Live-region stack of active toasts.
 *
 * On web, mounts inside {@link PickerPortal} with `position: fixed` and
 * `zIndex > 10000` so toasts appear above open `Modal` and `Drawer` hosts,
 * waiting until client hydration (`useSyncExternalStore`) when rendered on the
 * server. The `aria-live` container stays mounted even when empty so the
 * first toast is announced.
 */
export function ToastStack({
  toasts,
  position,
  showAccentBorder,
  onDismiss,
}: ToastStackProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const hydrated = useSyncExternalStore(emptySubscribe, getClientSnapshot, getServerSnapshot);

  if (Platform.OS === 'web' && !hydrated) {
    return null;
  }

  return (
    <PickerPortal>
      <View
        aria-live="polite"
        style={[
          styles.stack,
          toastStackPosition(position, insets, theme.spacing.lg),
          Platform.OS === 'web' && styles.webStack,
        ]}>
        {toasts.map((toast) => (
          <ToastItem
            key={toast.id}
            toast={toast}
            showAccentBorder={toast.showAccentBorder ?? showAccentBorder}
            onDismiss={onDismiss}
            fromTop={position.startsWith('top')}
          />
        ))}
      </View>
    </PickerPortal>
  );
}
