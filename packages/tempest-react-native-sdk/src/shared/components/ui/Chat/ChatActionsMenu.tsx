import type { ReactNode } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren, textOf } from '../../../utils/renderTextChildren';

import { createStyles } from './styles.module';

/**
 * One entry of a message's actions menu. Same shape as the web SDK
 * `ContextMenuItem`, which is not ported yet; named for the chat so it does not
 * clash with a future `ContextMenu` port.
 */
export type ChatMessageAction =
  | { label: ReactNode; onSelect?: () => void; disabled?: boolean; danger?: boolean }
  | { separator: true };

/**
 * Bottom action list for one message, shown in a transparent `Modal`. On
 * native the web context menu becomes this sheet, opened by a long press on
 * the bubble or by its `⋮` button.
 */
export function ChatActionsMenu({
  items,
  visible,
  title,
  onClose,
}: {
  items: readonly ChatMessageAction[];
  visible: boolean;
  title: string;
  onClose: () => void;
}) {
  const styles = useStyles(createStyles);
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.menuBackdrop} onPress={onClose} accessibilityLabel={title}>
        <View style={styles.menu} role="menu" accessibilityLabel={title} onStartShouldSetResponder={() => true}>
          {items.map((item, index) => {
            if ('separator' in item) return <View key={`sep-${index}`} style={styles.menuSeparator} />;
            return (
              <Pressable
                key={`item-${index}`}
                role="menuitem"
                accessibilityLabel={textOf(item.label)}
                accessibilityState={{ disabled: Boolean(item.disabled) }}
                disabled={item.disabled}
                style={({ pressed }) => [
                  styles.menuItem,
                  pressed && styles.menuItemPressed,
                  item.disabled && styles.menuItemDisabled,
                ]}
                onPress={() => {
                  onClose();
                  item.onSelect?.();
                }}>
                {renderTextChildren(item.label, (text) => (
                  <Text style={[styles.menuItemText, item.danger && styles.menuItemDanger]}>{text}</Text>
                ))}
              </Pressable>
            );
          })}
        </View>
      </Pressable>
    </Modal>
  );
}
