import { useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { useControllableState } from '../../shared/components/ui/internal/useControllableState';

import { assertIOS } from '../internal/assertIOS';
import { FieldFrame } from '../internal/FieldFrame';
import {
  accessibilityLabel,
  disabled as disabledModifier,
  labelsHidden,
  pickerStyle,
  SwiftPicker,
  SwiftText,
  tag,
} from '../internal/swiftUI';
import { ThemedHost } from '../internal/ThemedHost';

/** One entry of {@link Select}. Same shape as the web SDK `SelectOption`. */
export type SelectOption = {
  value: string | number;
  label: string;
  disabled?: boolean;
};

/** SwiftUI presentation of {@link Select}; iOS-only extra. */
export type SelectPresentation = 'menu' | 'segmented' | 'wheel' | 'inline';

/**
 * Props of the iOS {@link Select}. Mirrors the web SDK `SelectFieldProps`.
 *
 * Platform divergences: `onChange` receives the picked option value instead
 * of a DOM `ChangeEvent`; options come only from `options` (no `<option>`
 * children); `variant`, `caretIcon`, `className` and `wrapperClassName` have
 * no SwiftUI counterpart (`style` replaces the class names). `presentation`
 * is an iOS-only addition mapped to SwiftUI's `pickerStyle`.
 */
export type SelectProps = {
  options: SelectOption[];
  /** Controlled value. `''` means nothing chosen. */
  value?: string | number;
  /** Initial value for the uncontrolled mode. Default `''`. */
  defaultValue?: string | number;
  onChange?: (value: string | number) => void;
  label?: string;
  helperText?: string;
  error?: string;
  /** Shown while the value is `''`. */
  placeholder?: string;
  /** Keep the placeholder entry selectable so the field can go back to `''`. */
  clearable?: boolean;
  disabled?: boolean;
  /** SwiftUI style. Default `menu`. */
  presentation?: SelectPresentation;
  style?: StyleProp<ViewStyle>;
};

/**
 * Native SwiftUI picker (`@expo/ui`) with the web SDK `Select` API, controlled
 * or uncontrolled.
 *
 * The placeholder follows the web rules: it is an entry tagged `''` that
 * shows while nothing is chosen and, unless `clearable`, disappears once a
 * real option is picked. Disabled options get SwiftUI's `disabled` modifier.
 *
 * iOS-only (`tempest-react-native-sdk/ios`): throws in `__DEV__` and renders
 * `null` in production on other platforms.
 *
 * @param props - {@link SelectProps}.
 * @returns The framed native picker, or `null` off iOS in production.
 */
export function Select({
  options,
  value,
  defaultValue = '',
  onChange,
  label,
  helperText,
  error,
  placeholder,
  clearable = false,
  disabled = false,
  presentation = 'menu',
  style,
}: SelectProps) {
  const [current, setCurrent] = useControllableState(value, defaultValue, onChange);
  const [resetKey, setResetKey] = useState(0);
  if (!assertIOS('Select')) {
    return null;
  }
  const showEmpty = clearable || (placeholder !== undefined && current === '');
  const modifiers = [labelsHidden(), pickerStyle(presentation), disabledModifier(disabled)];
  if (label) {
    modifiers.push(accessibilityLabel(label));
  }
  const handleSelectionChange = (nextValue: string | number) => {
    if (options.some((option) => option.value === nextValue && option.disabled)) {
      setResetKey((k) => k + 1);
      return;
    }
    setCurrent(nextValue);
  };

  return (
    <FieldFrame label={label} helperText={helperText} error={error} disabled={disabled} style={style}>
      <ThemedHost matchContents>
        <SwiftPicker<string | number>
          key={resetKey}
          label={label}
          selection={current}
          onSelectionChange={handleSelectionChange}
          modifiers={modifiers}>
          {showEmpty ? <SwiftText modifiers={[tag('')]}>{placeholder ?? ''}</SwiftText> : null}
          {options.map((option) => (
            <SwiftText
              key={String(option.value)}
              modifiers={[tag(option.value), disabledModifier(Boolean(option.disabled))]}>
              {option.label}
            </SwiftText>
          ))}
        </SwiftPicker>
      </ThemedHost>
    </FieldFrame>
  );
}
