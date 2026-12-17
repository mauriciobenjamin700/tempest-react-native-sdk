import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useControllableState } from '../../shared/components/ui/internal/useControllableState';
import { textOf } from '../../shared/utils/renderTextChildren';

import { assertIOS } from '../internal/assertIOS';
import {
  accessibilityLabel as accessibilityLabelModifier,
  disabled as disabledModifier,
  SwiftToggle,
} from '../internal/swiftUI';
import { ThemedHost } from '../internal/ThemedHost';

/**
 * Props of the iOS {@link Switch}. Mirrors the web SDK `SwitchProps` (and the
 * root `Switch`).
 *
 * Platform divergences: `onChange` receives the next `checked` boolean
 * instead of a DOM `ChangeEvent`; `label` is rendered by SwiftUI, so a node
 * label is flattened to its text; `className` / `wrapperClassName` become
 * `style`; `name`, `value` and `ref` are not available.
 */
export type SwitchProps = {
  label?: ReactNode;
  checked?: boolean;
  /** Initial state for the uncontrolled mode. Default `false`. */
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Native SwiftUI `Toggle` (`@expo/ui`): the real UISwitch look, haptics and
 * VoiceOver behaviour, with the web SDK `Switch` API. Use the root `Switch`
 * when the same look is needed on every platform.
 *
 * iOS-only (`tempest-react-native-sdk/ios`): throws in `__DEV__` and renders
 * `null` in production on other platforms.
 *
 * @param props - {@link SwitchProps}.
 * @returns The native toggle row, or `null` off iOS in production.
 */
export function Switch({
  label,
  checked,
  defaultChecked = false,
  onChange,
  disabled = false,
  accessibilityLabel,
  style,
}: SwitchProps) {
  const [isOn, setOn] = useControllableState(checked, defaultChecked, onChange);
  if (!assertIOS('Switch')) {
    return null;
  }
  const modifiers = [disabledModifier(disabled)];
  if (accessibilityLabel) {
    modifiers.push(accessibilityLabelModifier(accessibilityLabel));
  }

  return (
    <View style={style}>
      <ThemedHost matchContents={{ vertical: true }}>
        <SwiftToggle
          label={label === undefined ? undefined : textOf(label)}
          isOn={isOn}
          onIsOnChange={setOn}
          modifiers={modifiers}
        />
      </ThemedHost>
    </View>
  );
}
