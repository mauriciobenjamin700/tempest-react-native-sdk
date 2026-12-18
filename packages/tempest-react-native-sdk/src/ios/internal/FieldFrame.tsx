import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { ErrorText } from '../../shared/components/ui/ErrorText';
import { Label } from '../../shared/components/ui/Label';
import { ThemedText } from '../../shared/components/ui/ThemedText';
import { useStyles } from '../../shared/hooks/useStyles';

import { createFieldFrameStyles } from './fieldFrame.styles';

/** Props of {@link FieldFrame}. */
export type FieldFrameProps = {
  label?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/**
 * The label / control / helper-or-error column the web SDK fields share,
 * drawn with the root `Label` and `ErrorText` so the iOS-native controls sit
 * in forms next to the cross-platform inputs without a visual seam. The error
 * replaces the helper text, as in the web `Input`.
 *
 * @param props - {@link FieldFrameProps}.
 * @returns The framed control.
 */
export function FieldFrame({ label, helperText, error, disabled, style, children }: FieldFrameProps) {
  const styles = useStyles(createFieldFrameStyles);

  return (
    <View style={[styles.wrapper, style]}>
      {label ? (
        <Label disabled={disabled} tone={error ? 'error' : 'muted'}>
          {label}
        </Label>
      ) : null}
      <View style={[styles.control, Boolean(error) && styles.controlError]}>{children}</View>
      {error ? (
        <ErrorText>{error}</ErrorText>
      ) : helperText ? (
        <ThemedText type="caption" themeColor="textMuted">
          {helperText}
        </ThemedText>
      ) : null}
    </View>
  );
}
