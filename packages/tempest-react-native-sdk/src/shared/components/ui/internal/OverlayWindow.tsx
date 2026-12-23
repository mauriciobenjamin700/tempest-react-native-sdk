import { type ReactNode, useContext } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';

import { ActivityModal } from './ActivityModal';
import { ignoreCloseRequest } from './overlay';
import { OverlayLayerContext } from './overlayLayer';

/** Props of {@link OverlayWindow}. */
export type OverlayWindowProps = {
  open: boolean;
  /** Accessible name forwarded to the native `Modal` host on web. */
  label?: string;
  /** Called on `Escape` (web) and the Android back button; `undefined` ignores them. */
  onRequestClose?: () => void;
  /** Native fade of the whole window. Default `"none"`. */
  animationType?: 'none' | 'fade';
  children: ReactNode;
};

/**
 * Native window shared by the SDK's Modal and Drawer: a transparent React
 * Native `Modal` (no portal host) whose content avoids the software
 * keyboard on iOS and Android, so a form inside a centered dialog or a
 * bottom sheet stays visible while typing. Android's mandatory edge-to-edge
 * mode prevents `adjustResize` from shrinking the window, so both mobile
 * platforms pad; web has no software keyboard, so `behavior` is `undefined`.
 *
 * On web, `aria-label` is forwarded to the `Modal` host, which owns
 * `role="dialog"` and `aria-modal` in react-native-web.
 *
 * It also renders the stacked overlay from {@link OverlayLayerContext} inside
 * its own native window, after the content, so `ModalsProvider` entries
 * present one above the other on iOS. Its children see a `null` layer.
 */
export function OverlayWindow({
  open,
  label,
  onRequestClose,
  animationType = 'none',
  children,
}: OverlayWindowProps) {
  const layer = useContext(OverlayLayerContext);
  return (
    <ActivityModal
      transparent
      visible={open}
      animationType={animationType}
      statusBarTranslucent
      aria-label={Platform.OS === 'web' ? label : undefined}
      onRequestClose={onRequestClose ?? ignoreCloseRequest}>
      <OverlayLayerContext.Provider value={null}>
        <KeyboardAvoidingView
          testID="tempest-overlay-keyboard-avoider"
          behavior={Platform.OS === 'web' ? undefined : 'padding'}
          style={styles.fill}>
          {children}
        </KeyboardAvoidingView>
      </OverlayLayerContext.Provider>
      {open ? layer : null}
    </ActivityModal>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
