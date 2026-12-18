import { type PropsWithChildren, type ReactNode, useState } from 'react';
import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren, textOf } from '../../../utils/renderTextChildren';

import { ThemedText } from '../ThemedText';
import { ThemedView } from '../ThemedView';
import { createStyles } from './styles.module';

/**
 * Props of {@link Collapsible}.
 *
 * `open` + `onOpenChange` make it controlled (this is how `Accordion` drives
 * each item); without `open` it keeps its own state seeded by `defaultOpen`.
 * Text-like `children` (strings, numbers, or arrays/fragments mixing them) are
 * wrapped in a themed `Text`.
 */
export type CollapsibleProps = PropsWithChildren<{
  /**
   * Trigger text. Strings, numbers and arrays mixing them are wrapped in a
   * themed `Text`; React elements are rendered as they are.
   */
  title: ReactNode;
  /** Uncontrolled initial state. Default `false`. */
  defaultOpen?: boolean;
  /** Controlled open state. */
  open?: boolean;
  /** Called with the next open state when the trigger is pressed. */
  onOpenChange?: (open: boolean) => void;
  /** Blocks the toggle and announces the trigger as disabled. */
  disabled?: boolean;
  /** Replaces the default chevron. Text-like values are wrapped in a `Text`. */
  icon?: ReactNode;
  /** Extra style for the content box (e.g. `Accordion` drops its own border). */
  contentStyle?: StyleProp<ViewStyle>;
  /** Accessible name of the trigger; defaults to the text of `title` when it has one. */
  accessibilityLabel?: string;
  testID?: string;
}>;

/**
 * Disclosure section: a pressable header that shows or hides its content.
 * Exposes `accessibilityRole="button"` with `aria-expanded` and `aria-disabled`.
 */
export function Collapsible({
  children,
  title,
  defaultOpen = false,
  open,
  onOpenChange,
  disabled = false,
  icon,
  contentStyle,
  accessibilityLabel,
  testID,
}: CollapsibleProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isOpen = open ?? internalOpen;
  const styles = useStyles(createStyles);

  const toggle = () => {
    if (disabled) return;
    const next = !isOpen;
    if (open === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };

  return (
    <View style={styles.container}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? textOf(title)}
        aria-expanded={isOpen}
        aria-disabled={disabled}
        disabled={disabled}
        style={({ pressed }) => [
          styles.heading,
          pressed && !disabled && styles.pressedHeading,
          disabled && styles.disabledHeading,
        ]}
        onPress={toggle}>
        <View style={styles.iconChip}>
          <View style={isOpen ? styles.chevronOpen : undefined}>
            {icon != null ? (
              renderTextChildren(icon, (text) => (
                <ThemedText type="smallBold" themeColor="textSecondary" style={styles.chevron}>
                  {text}
                </ThemedText>
              ))
            ) : (
              <ThemedText type="smallBold" themeColor="textSecondary" style={styles.chevron}>
                ›
              </ThemedText>
            )}
          </View>
        </View>

        {renderTextChildren(title, (text) => (
          <ThemedText type="smallBold" style={styles.title}>
            {text}
          </ThemedText>
        ))}
      </Pressable>

      {isOpen ? (
        <ThemedView type="surfaceSubtle" style={[styles.content, contentStyle]}>
          {renderTextChildren(children, (text) => (
            <ThemedText type="small">{text}</ThemedText>
          ))}
        </ThemedView>
      ) : null}
    </View>
  );
}
