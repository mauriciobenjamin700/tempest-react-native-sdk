import type { ReactNode } from 'react';
import type { AccessibilityProps, PlatformOSType } from 'react-native';

import { textOf } from '../../../utils/renderTextChildren';

/** Inputs used to compute accessible name and hint for a choice control. */
export type ChoiceA11yInput = {
  /** Main label rendered next to the control. */
  label?: ReactNode;
  /** Secondary description rendered under the label. */
  description?: ReactNode;
  /** Consumer-provided accessible name; always takes precedence. */
  accessibilityLabel?: string;
  /** Consumer-provided accessible hint; always takes precedence. */
  accessibilityHint?: string;
};

/**
 * Computes `accessibilityLabel` and `accessibilityHint` for `Checkbox`,
 * `Radio`, and `Switch`.
 *
 * - On `web`, only explicit consumer overrides are returned, because the
 *   browser derives the accessible name and description from the rendered
 *   label/description nodes (matching `<label>` in the web SDK).
 * - On native platforms, when `label` is text-like (`textOf(label)`), setting
 *   `accessibilityLabel` replaces the `Pressable` child subtree for screen
 *   readers and would silence `description`; `textOf(description)` is therefore
 *   exposed as `accessibilityHint`.
 * - When `label` holds non-text elements (`textOf(label)` is `undefined`),
 *   `accessibilityLabel` is omitted so the platform reads the rendered
 *   children directly, and `description` is not repeated as a hint.
 *
 * @param input - Label, description, and explicit accessibility overrides.
 * @param os - Target platform (`Platform.OS`).
 * @returns Props to spread on the `Pressable`.
 */
export function choiceA11yProps(
  input: ChoiceA11yInput,
  os: PlatformOSType
): Pick<AccessibilityProps, 'accessibilityLabel' | 'accessibilityHint'> {
  if (os === 'web') {
    return {
      ...(input.accessibilityLabel !== undefined
        ? { accessibilityLabel: input.accessibilityLabel }
        : {}),
      ...(input.accessibilityHint !== undefined
        ? { accessibilityHint: input.accessibilityHint }
        : {}),
    };
  }

  const label = input.accessibilityLabel ?? textOf(input.label);
  const hint =
    input.accessibilityHint ?? (label ? textOf(input.description) : undefined);

  return {
    ...(label !== undefined ? { accessibilityLabel: label } : {}),
    ...(hint !== undefined ? { accessibilityHint: hint } : {}),
  };
}
