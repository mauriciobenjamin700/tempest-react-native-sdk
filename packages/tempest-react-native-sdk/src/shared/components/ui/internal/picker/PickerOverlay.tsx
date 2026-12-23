import { type ComponentRef, type ReactNode, type RefObject, useRef } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  View,
} from 'react-native';

import { useStyles } from '../../../../hooks/useStyles';
import { ActivityModal } from '../ActivityModal';
import { COMMON_MESSAGES } from '../../../../../services/i18n/messages/common';
import { PICKER_MESSAGES } from '../../../../../services/i18n/messages/picker';
import { type TempestLocale, useTempestText } from '../../../../../services/i18n/useTempestText';

import { ThemedText } from '../../ThemedText';
import type { PickerOption } from './foldText';
import { PickerPortal } from './PickerPortal';
import { createPickerStyles } from './styles.module';
import type { PickerState } from './usePickerState';
import { useRevealActiveOption } from './useRevealActiveOption';
import { useSheetSlideIn } from './useSheetSlideIn';
import { isWebPicker } from './webAria';
import { useWebDropdownPlacement } from './webDropdownPlacement';

/** Props of {@link PickerOverlay}. */
export type PickerOverlayProps = {
  /** Open state, close actions and the field anchor of the picker. */
  picker: Pick<PickerState<PickerOption>, 'open' | 'close' | 'cancelClose' | 'activeIndex'>;
  /** The field `View`: the portalled web list is placed against it. */
  anchorRef: RefObject<ComponentRef<typeof View> | null>;
  /** Web: lift the list out of the tree (default `true`), see the component docs. */
  portal?: boolean;
  /** Sheet title on Android/iOS (the field label). */
  title?: string;
  /** Rendered above the list in the native sheet (the search input). */
  header?: ReactNode;
  /** The option list. */
  children: ReactNode;
  /**
   * The field's raw `locale` prop, for the sheet's backdrop
   * (`tempest.picker.closeList`) and close button (`tempest.common.close`).
   */
  locale?: TempestLocale;
};

/**
 * Where the option list of the form pickers lives.
 *
 * - **Web:** a list under the field, so focus stays in the field and the web
 *   SDK keyboard model applies. With `portal` (default) it is mounted at the
 *   end of `document.body` by {@link PickerPortal} and placed with
 *   `position: fixed` against `anchorRef` (flipped above when there is
 *   no room below, following scroll and resize), so no wrapper stacking
 *   context or `ScrollView` clips it. With `portal={false}` it is anchored in
 *   flow (`position: absolute`). A `mousedown` anywhere on the list (option,
 *   padding, scrollbar, empty message) is `preventDefault`-ed so the field
 *   keeps focus, and cancels any pending blur close.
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
  picker,
  anchorRef,
  portal = true,
  title,
  header,
  children,
  locale,
}: PickerOverlayProps) {
  const { open, close: onClose } = picker;
  const styles = useStyles(createPickerStyles);
  const web = isWebPicker();
  const translateY = useSheetSlideIn(open && !web);
  const placement = useWebDropdownPlacement(anchorRef, open && web && portal);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const text = useTempestText(PICKER_MESSAGES, locale);
  const common = useTempestText(COMMON_MESSAGES, locale);
  useRevealActiveOption(scrollRef, picker.activeIndex, open && web && (!portal || placement !== null));

  if (!open) {
    return null;
  }

  if (web) {
    const list = (
      <View
        style={[
          styles.dropdown,
          portal ? [styles.dropdownPortal, placement ?? styles.dropdownUnmeasured] : styles.dropdownInFlow,
        ]}
        {...webListMouseDown(picker.cancelClose)}>
        <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </View>
    );
    return portal ? <PickerPortal>{list}</PickerPortal> : list;
  }

  return (
    <ActivityModal transparent visible animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.sheetRoot}>
        <Pressable
          role="button"
          accessibilityLabel={text.t('tempest.picker.closeList')}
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
              accessibilityLabel={common.t('tempest.common.close')}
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
    </ActivityModal>
  );
}

/**
 * The web SDK `onListMouseDown`: `preventDefault` on a `mousedown` in the list
 * keeps focus on the field, so pressing the scrollbar or the padding never
 * blurs it, and `cancelClose` drops a close a blur already scheduled.
 * React Native does not type `onMouseDown`; react-native-web forwards it.
 *
 * @param cancelClose - The picker's `cancelClose`.
 * @returns The `onMouseDown` prop.
 */
function webListMouseDown(cancelClose: () => void): Record<string, unknown> {
  return {
    onMouseDown: (event: { preventDefault: () => void }) => {
      event.preventDefault();
      cancelClose();
    },
  };
}
