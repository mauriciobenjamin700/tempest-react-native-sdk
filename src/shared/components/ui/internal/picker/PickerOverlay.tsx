import type { ReactNode } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  View,
} from 'react-native';

import { useStyles } from '@/shared/hooks';

import { ThemedText } from '../../ThemedText';
import { PICKER_MESSAGES } from './messages';
import { createPickerStyles } from './styles.module';
import { useSheetSlideIn } from './useSheetSlideIn';
import { isWebPicker } from './webAria';

/** Props of {@link PickerOverlay}. */
export type PickerOverlayProps = {
  open: boolean;
  onClose: () => void;
  /** Sheet title on Android/iOS (the field label). */
  title?: string;
  /** Rendered above the list in the native sheet (the search input). */
  header?: ReactNode;
  /** The option list. */
  children: ReactNode;
};

/**
 * Where the option list of the form pickers lives.
 *
 * - **Web:** a list anchored under the field (`position: absolute`), so focus
 *   stays in the field and the web SDK keyboard model applies. Unlike the web
 *   SDK `portal`, it is not lifted out of the tree, so an ancestor with
 *   `overflow: hidden` clips it.
 * - **Android/iOS:** a bottom sheet in a transparent `Modal`, with a backdrop
 *   and a close button that dismiss it, a title and an optional header (the
 *   search input). The hardware back button closes it via `onRequestClose`.
 *   The `Modal` fades (so the backdrop does not slide up) while the sheet
 *   slides in on its own, unless the OS asks for reduced motion. The sheet
 *   sits in a `KeyboardAvoidingView` (`behavior="padding"`): the search box
 *   is auto-focused, and a `Modal` window is never resized for the keyboard
 *   on iOS, nor reliably on Android edge-to-edge. The padding is the measured
 *   overlap between the sheet and the keyboard, so it stays `0` where the
 *   window did resize.
 *
 * @param props - {@link PickerOverlayProps}.
 * @returns The overlay, or `null` while closed.
 */
export function PickerOverlay({
  open,
  onClose,
  title,
  header,
  children,
}: PickerOverlayProps) {
  const styles = useStyles(createPickerStyles);
  const web = isWebPicker();
  const translateY = useSheetSlideIn(open && !web);

  if (!open) {
    return null;
  }

  if (web) {
    return (
      <View style={styles.dropdown}>
        <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
      </View>
    );
  }

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.sheetRoot}>
        <Pressable
          role="button"
          accessibilityLabel={PICKER_MESSAGES.sheetBackdrop}
          style={styles.backdrop}
          onPress={onClose}
        />
        <Animated.View
          style={[styles.sheet, { transform: [{ translateY }] }]}
          accessibilityViewIsModal
          aria-modal>
          <View style={styles.sheetHeader}>
            <ThemedText type="smallBold" style={styles.sheetTitle}>
              {title ?? ''}
            </ThemedText>
            <Pressable
              role="button"
              accessibilityLabel={PICKER_MESSAGES.sheetClose}
              hitSlop={8}
              onPress={onClose}>
              <ThemedText type="heading" themeColor="textMuted">
                ×
              </ThemedText>
            </Pressable>
          </View>
          {header}
          <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
