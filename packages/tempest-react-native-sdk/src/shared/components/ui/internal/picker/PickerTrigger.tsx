import type { ComponentRef, ReactNode, Ref } from 'react';
import {
  type KeyDownEvent,
  Pressable,
  type StyleProp,
  Text,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../../hooks/useStyles';
import { useTheme } from '../../../../hooks/useTheme';
import { renderTextChildren } from '../../../../utils/renderTextChildren';

import { CaretIcon } from './CaretIcon';
import { createPickerStyles } from './styles.module';
import type { WebAriaProps } from './webAria';

/** Props of {@link PickerTrigger}. */
export type PickerTriggerProps = {
  ref?: Ref<ComponentRef<typeof View>>;
  nativeID?: string;
  testID?: string;
  /** Accessible name (`label` or `aria-label`). */
  accessibilityLabel?: string;
  /** `nativeID` of the element naming the control (`aria-labelledby`). */
  labelledBy?: string;
  /** Read after the name: the error or the helper text. */
  accessibilityHint?: string;
  /** Text of the current value; empty shows the placeholder. */
  text?: string;
  placeholder?: string;
  expanded: boolean;
  disabled: boolean;
  /** Replaces the chevron (text is wrapped in a `Text`); `null` hides it. */
  caretIcon?: ReactNode;
  onPress: () => void;
  onKeyDown?: (event: KeyDownEvent) => void;
  onBlur?: () => void;
  /** DOM-only ARIA attributes, already filtered by `webAriaProps`. */
  webAria?: WebAriaProps;
  style?: StyleProp<ViewStyle>;
};

/**
 * The pressable control that opens a picker list: `role="combobox"` with
 * `expanded`/`disabled` state, the current value (or the muted placeholder)
 * and the chevron. Used by `Select` on every platform and by `Combobox` and
 * `MultiSelect` on Android/iOS, where typing happens in the sheet instead.
 *
 * @param props - {@link PickerTriggerProps}.
 * @returns The trigger.
 */
export function PickerTrigger({
  ref,
  nativeID,
  testID,
  accessibilityLabel,
  labelledBy,
  accessibilityHint,
  text,
  placeholder,
  expanded,
  disabled,
  caretIcon,
  onPress,
  onKeyDown,
  onBlur,
  webAria,
  style,
}: PickerTriggerProps) {
  const theme = useTheme();
  const styles = useStyles(createPickerStyles);
  const showsValue = Boolean(text);

  return (
    <Pressable
      ref={ref}
      nativeID={nativeID}
      testID={testID}
      role="combobox"
      accessibilityLabel={accessibilityLabel}
      aria-labelledby={labelledBy}
      accessibilityHint={accessibilityHint}
      accessibilityValue={showsValue ? { text } : undefined}
      accessibilityState={{ expanded, disabled }}
      aria-expanded={expanded}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      style={({ pressed }) => [
        styles.field,
        style,
        expanded && styles.fieldFocused,
        pressed && styles.fieldPressed,
        disabled && styles.fieldDisabled,
      ]}
      {...webAria}>
      <Text
        numberOfLines={1}
        style={[styles.valueText, !showsValue && styles.placeholderText]}>
        {showsValue ? text : (placeholder ?? '')}
      </Text>
      {caretIcon === null ? null : (
        <View style={styles.caret} aria-hidden>
          {caretIcon === undefined
            ? <CaretIcon color={theme.colors.textMuted} />
            : renderTextChildren(caretIcon, styles.placeholderText)}
        </View>
      )}
    </Pressable>
  );
}
