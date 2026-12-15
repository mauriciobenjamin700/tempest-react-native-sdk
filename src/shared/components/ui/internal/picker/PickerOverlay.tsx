import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';

import { useStyles } from '@/shared/hooks';

import { ThemedText } from '../../ThemedText';
import { createPickerStyles } from './styles.module';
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

  if (!open) {
    return null;
  }

  if (isWebPicker()) {
    return (
      <View style={styles.dropdown}>
        <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
      </View>
    );
  }

  return (
    <Modal transparent visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.sheetRoot}>
        <Pressable
          role="button"
          accessibilityLabel="Fechar lista"
          style={styles.backdrop}
          onPress={onClose}
        />
        <View style={styles.sheet} accessibilityViewIsModal aria-modal>
          <View style={styles.sheetHeader}>
            <ThemedText type="smallBold" style={styles.sheetTitle}>
              {title ?? ''}
            </ThemedText>
            <Pressable
              role="button"
              accessibilityLabel="Fechar"
              hitSlop={8}
              onPress={onClose}>
              <ThemedText type="heading" themeColor="textMuted">
                ×
              </ThemedText>
            </Pressable>
          </View>
          {header}
          <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}
