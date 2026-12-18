import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { TextInput, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';

import { ErrorText } from '../ErrorText';
import { Label } from '../Label';
import { ThemedText } from '../ThemedText';
import { applyCellText, type CellSelection } from './logic';
import { createStyles } from './styles.module';
import type { PinInputProps } from './types';

export type { PinInputSize, PinInputType } from './logic';
export type { PinInputProps } from './types';

/**
 * One-time-password style input — N independent cells, paste/autofill
 * support, auto-advance on input, backspace flows back, arrow keys navigate
 * (on web and hardware keyboards). Controlled or uncontrolled.
 *
 * The value is one joined string, as in the web SDK, so an empty cell in the
 * middle closes up: clearing cell 3 of `123456` gives `12456`, and typing in
 * cell 5 while only two cells are filled lands in cell 3. This is inherited
 * web SDK behaviour, kept for parity.
 *
 * @example
 * <PinInput length={6} type="numeric" onComplete={(otp) => verify(otp)} />
 */
export function PinInput({
  length = 6,
  type = 'numeric',
  size = 'md',
  value,
  defaultValue,
  onChange,
  onComplete,
  masked = false,
  label,
  helperText,
  error,
  disabled = false,
  autoFocus = false,
  id,
  style,
  testID,
  ref,
}: PinInputProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const isControlled = value !== undefined;
  const [internal, setInternal] = useState(defaultValue ?? '');
  const current = isControlled ? value : internal;
  const cells = Array.from({ length }, (_, index) => current[index] ?? '');
  const inputsRef = useRef<(ComponentRef<typeof TextInput> | null)[]>([]);
  const selectionsRef = useRef<(CellSelection | undefined)[]>([]);

  useEffect(() => {
    if (autoFocus) inputsRef.current[0]?.focus();
  }, [autoFocus]);

  const update = (next: string) => {
    const trimmed = next.slice(0, length);
    if (!isControlled) setInternal(trimmed);
    onChange?.(trimmed);
    if (trimmed.length === length) onComplete?.(trimmed);
  };

  const focusCell = (index: number) => {
    inputsRef.current[Math.max(0, Math.min(length - 1, index))]?.focus();
  };

  const onCellText = (index: number, text: string) => {
    const selection = selectionsRef.current[index];
    const edit = applyCellText(cells, index, text, type, selection);
    if (!edit) return;
    update(edit.value);
    if (edit.focus !== index) focusCell(edit.focus);
  };

  const onCellKey = (index: number, key: string) => {
    if (key === 'Backspace' && !cells[index] && index > 0) {
      const next = cells.slice();
      next[index - 1] = '';
      update(next.join(''));
      focusCell(index - 1);
    } else if (key === 'ArrowLeft') focusCell(index - 1);
    else if (key === 'ArrowRight') focusCell(index + 1);
  };

  return (
    <View
      ref={ref}
      nativeID={id}
      testID={testID}
      style={[styles.wrapper, style]}>
      {label ? (
        <Label disabled={disabled} tone={error ? 'error' : 'muted'}>
          {label}
        </Label>
      ) : null}
      <View role="group" accessibilityLabel={label} style={styles.cells}>
        {cells.map((cell, index) => (
          <TextInput
            key={index}
            ref={(node) => {
              inputsRef.current[index] = node;
            }}
            value={cell}
            editable={!disabled}
            secureTextEntry={masked}
            selectTextOnFocus
            keyboardType={type === 'numeric' ? 'number-pad' : 'default'}
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            textContentType={index === 0 ? 'oneTimeCode' : 'none'}
            accessibilityLabel={`Dígito ${index + 1}`}
            accessibilityHint={error || (index === 0 ? helperText : undefined)}
            accessibilityState={{ disabled }}
            style={[
              styles.cell,
              styles[`cell_${size}`],
              Boolean(error) && styles.cellError,
              disabled && styles.cellDisabled,
            ]}
            selectionColor={theme.colors.accent}
            onSelectionChange={(event) => {
              selectionsRef.current[index] = event.nativeEvent.selection;
            }}
            onChangeText={(text) => onCellText(index, text)}
            onKeyPress={(event) => onCellKey(index, event.nativeEvent.key)}
          />
        ))}
      </View>
      {error ? (
        <ErrorText>{error}</ErrorText>
      ) : helperText ? (
        <ThemedText type="caption" style={styles.helper}>
          {helperText}
        </ThemedText>
      ) : null}
    </View>
  );
}
