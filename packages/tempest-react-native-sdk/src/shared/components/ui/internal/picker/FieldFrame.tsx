import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../../hooks/useStyles';

import { ErrorText } from '../../ErrorText';
import { Label } from '../../Label';
import { ThemedText } from '../../ThemedText';
import { createPickerStyles } from './styles.module';

/** Props of {@link FieldFrame}. */
export type FieldFrameProps = {
  label?: string;
  required?: boolean;
  disabled?: boolean;
  helperText?: string;
  error?: string;
  /** `nativeID` given to the label, so the control can point at it. */
  labelID?: string;
  /** `nativeID` given to the error or helper message for `aria-describedby`. */
  messageID?: string;
  /** Raises the frame above its siblings while the web list is open. */
  raised?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/**
 * Label, control and helper/error slot shared by the form pickers, matching
 * the `wrapper > label + control + helper|error` layout of the web SDK fields.
 * The error replaces the helper text and is announced through
 * {@link ErrorText} (`role="alert"`).
 *
 * @param props - {@link FieldFrameProps}.
 * @returns The framed field.
 */
export function FieldFrame({
  label,
  required = false,
  disabled = false,
  helperText,
  error,
  labelID,
  messageID,
  raised = false,
  style,
  children,
}: FieldFrameProps) {
  const styles = useStyles(createPickerStyles);

  return (
    <View style={[styles.frame, raised && styles.frameOpen, style]}>
      {label ? (
        <Label
          nativeID={labelID}
          required={required}
          disabled={disabled}
          tone={error ? 'error' : 'muted'}>
          {label}
        </Label>
      ) : null}
      {children}
      {error ? (
        <ErrorText nativeID={messageID}>{error}</ErrorText>
      ) : helperText ? (
        <ThemedText nativeID={messageID} type="caption" style={styles.helper}>
          {helperText}
        </ThemedText>
      ) : null}
    </View>
  );
}
