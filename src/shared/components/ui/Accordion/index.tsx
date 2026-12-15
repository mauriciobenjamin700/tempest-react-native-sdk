import { type ReactNode, useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '@/shared/hooks';

import { Collapsible } from '../Collapsible';
import { createStyles } from './styles.module';

/** One section of an {@link Accordion}. */
export type AccordionItem = {
  /** Stable identifier, used in `value` / `defaultValue` / `onChange`. */
  id: string;
  title: ReactNode;
  children: ReactNode;
  disabled?: boolean;
};

/**
 * Props of {@link Accordion}. Same API as the web SDK.
 *
 * Platform divergence: `className` is replaced by `style`, and `testID` is
 * added; each trigger gets `testID` `${testID}-${item.id}` when it is set.
 */
export type AccordionProps = {
  items: AccordionItem[];
  /** When `true` several items can be open at once. Default `false`. */
  multiple?: boolean;
  /** Controlled open ids. */
  value?: string[];
  /** Uncontrolled initial open ids. */
  defaultValue?: string[];
  /** Called with the next list of open ids. */
  onChange?: (openIds: string[]) => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * Accessible accordion built from {@link Collapsible} items. Single mode by
 * default (opening one closes the other); pass `multiple` to allow several.
 * Controlled via `value` + `onChange` or uncontrolled via `defaultValue`.
 * Each trigger exposes `accessibilityRole="button"` with
 * `accessibilityState.expanded` / `disabled` (`aria-expanded` on web).
 * Items are split by a hairline separator (none after the last one, so it
 * does not double the container border), and each panel drops the
 * Collapsible's own border because the accordion already frames it.
 */
export function Accordion({
  items,
  multiple = false,
  value,
  defaultValue,
  onChange,
  style,
  testID,
}: AccordionProps) {
  const styles = useStyles(createStyles);
  const isControlled = value !== undefined;
  const [internalOpen, setInternalOpen] = useState<string[]>(defaultValue ?? []);
  const openIds = isControlled ? value : internalOpen;

  const toggle = (id: string) => {
    const isOpen = openIds.includes(id);
    const next = multiple
      ? isOpen
        ? openIds.filter((openId) => openId !== id)
        : [...openIds, id]
      : isOpen
        ? []
        : [id];
    if (!isControlled) setInternalOpen(next);
    onChange?.(next);
  };

  return (
    <View testID={testID} style={[styles.accordion, style]}>
      {items.map((item, index) => (
        <View key={item.id} style={[styles.item, index === items.length - 1 && styles.itemLast]}>
          <Collapsible
            testID={testID ? `${testID}-${item.id}` : undefined}
            title={item.title}
            open={openIds.includes(item.id)}
            disabled={item.disabled}
            contentStyle={styles.content}
            onOpenChange={() => toggle(item.id)}>
            {item.children}
          </Collapsible>
        </View>
      ))}
    </View>
  );
}
