import { Pressable, Text, View } from 'react-native';

import { ActivityModal } from '../internal/ActivityModal';
import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren, textOf } from '../../../utils/renderTextChildren';

import type { ContextMenuItem } from '../ContextMenu/types';
import { createStyles } from './styles.module';

/**
 * One entry of a message's actions menu: an alias of the `ContextMenuItem` of
 * `/ui` (the web SDK shape), kept under the chat's name for source
 * compatibility. The chat shows the list in its own bottom sheet, not in a
 * `ContextMenu`.
 */
export type ChatMessageAction = ContextMenuItem;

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
    <ActivityModal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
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
    </ActivityModal>
  );
}
