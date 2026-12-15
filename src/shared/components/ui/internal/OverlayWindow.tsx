import { type ReactNode, useContext } from 'react';
import { KeyboardAvoidingView, Modal as NativeModal, Platform, StyleSheet } from 'react-native';

import { ignoreCloseRequest } from './overlay';
import { OverlayLayerContext } from './overlayLayer';

/** Props of {@link OverlayWindow}. */
export type OverlayWindowProps = {
  open: boolean;
  /** Called on `Escape` (web) and the Android back button; `undefined` ignores them. */
  onRequestClose?: () => void;
  /** Native fade of the whole window. Default `"none"`. */
  animationType?: 'none' | 'fade';
  children: ReactNode;
};

/**
 * Native window shared by the SDK's Modal and Drawer: a transparent React
 * Native `Modal` (no portal host) whose content avoids the software
 * keyboard on iOS, so a form inside a centered dialog or a bottom sheet
 * stays visible while typing. Android already resizes the window for the
 * keyboard (`adjustResize`) and web has none, so the view only pads on iOS.
 *
 * It also renders the stacked overlay from {@link OverlayLayerContext} inside
 * its own native window, after the content, so `ModalsProvider` entries
 * present one above the other on iOS. Its children see a `null` layer.
 */
export function OverlayWindow({
  open,
  onRequestClose,
  animationType = 'none',
  children,
}: OverlayWindowProps) {
  const layer = useContext(OverlayLayerContext);
  return (
    <NativeModal
      transparent
      visible={open}
      animationType={animationType}
      statusBarTranslucent
      onRequestClose={onRequestClose ?? ignoreCloseRequest}>
      <OverlayLayerContext.Provider value={null}>
        <KeyboardAvoidingView
          testID="tempest-overlay-keyboard-avoider"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.fill}>
          {children}
        </KeyboardAvoidingView>
      </OverlayLayerContext.Provider>
      {open ? layer : null}
    </NativeModal>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
