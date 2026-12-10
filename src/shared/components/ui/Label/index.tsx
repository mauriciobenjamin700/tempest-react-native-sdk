import type { ReactNode } from 'react';
import {
  type StyleProp,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '@/shared/hooks';

import { ThemedText } from '../ThemedText';
import { createStyles } from './styles.module';

export type LabelTone = 'default' | 'muted' | 'error';

export type LabelProps = {
  children: ReactNode;
  required?: boolean;
  disabled?: boolean;
  tone?: LabelTone;
  hint?: string;
  error?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  nativeID?: string;
  testID?: string;
};

export function Label({
  children,
  required = false,
  disabled = false,
  tone = 'default',
  hint,
  error,
  style,
  textStyle,
  nativeID,
  testID,
}: LabelProps) {
  const styles = useStyles(createStyles);
  const effectiveTone: LabelTone = error ? 'error' : tone;

  return (
    <View
      testID={testID}
      accessibilityState={{ disabled }}
      style={[styles.container, disabled && styles.disabled, style]}>
      <View style={styles.row}>
        <ThemedText
          nativeID={nativeID}
          type="smallBold"
          style={[styles[`tone_${effectiveTone}`], textStyle]}>
          {children}
        </ThemedText>
        {required ? (
          <ThemedText
            type="smallBold"
            style={styles.required}
            accessibilityLabel="obrigatório">
            *
          </ThemedText>
        ) : null}
      </View>

      {error ? (
        <ThemedText type="caption" style={styles.errorText}>
          {error}
        </ThemedText>
      ) : hint ? (
        <ThemedText type="caption" style={styles.hintText}>
          {hint}
        </ThemedText>
      ) : null}
    </View>
  );
}
