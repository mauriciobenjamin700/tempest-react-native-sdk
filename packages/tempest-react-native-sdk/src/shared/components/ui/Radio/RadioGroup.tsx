import { type ReactNode, useId } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { useControllableState } from '../internal/useControllableState';
import { RadioGroupContext } from './context';
import { createStyles } from './styles.module';

/**
 * Props of {@link RadioGroup}. Mirrors the web SDK `RadioGroupProps`; only
 * `className` diverges, replaced by `style`.
 */
export type RadioGroupProps = {
  /** Selected value (controlled). */
  value?: string;
  /** Default selected value (uncontrolled). */
  defaultValue?: string;
  /** Called with the next selected value. */
  onChange?: (value: string) => void;
  /** Group name shared by every Radio. Auto-generated if omitted. */
  name?: string;
  /** Disable every Radio inside. */
  disabled?: boolean;
  /** Lay out radios horizontally. Default `false` (column). */
  horizontal?: boolean;
  /** Style of the group container (replaces `className`). */
  style?: StyleProp<ViewStyle>;
  /** Accessible name announced for the group. */
  accessibilityLabel?: string;
  /** Test identifier of the group container. */
  testID?: string;
  children: ReactNode;
};

/**
 * Wraps multiple Radio children and coordinates selection via context.
 * Pass `value` for controlled mode or `defaultValue` for uncontrolled. Renders
 * `role="radiogroup"` without `accessible`, so each Radio stays individually
 * focusable by TalkBack/VoiceOver instead of being merged into one element.
 *
 * @param props - {@link RadioGroupProps}.
 * @returns The group container.
 */
export function RadioGroup({
  value,
  defaultValue,
  onChange,
  name,
  disabled,
  horizontal = false,
  style,
  accessibilityLabel,
  testID,
  children,
}: RadioGroupProps) {
  const styles = useStyles(createStyles);
  const generatedName = useId();
  const [current, setCurrent] = useControllableState<string | undefined>(
    value,
    defaultValue,
    (next) => {
      if (next !== undefined) {
        onChange?.(next);
      }
    }
  );

  return (
    <RadioGroupContext.Provider
      value={{
        name: name ?? generatedName,
        value: current,
        onChange: setCurrent,
        disabled,
      }}>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={accessibilityLabel}
        testID={testID}
        style={[styles.group, horizontal && styles.horizontal, style]}>
        {children}
      </View>
    </RadioGroupContext.Provider>
  );
}
