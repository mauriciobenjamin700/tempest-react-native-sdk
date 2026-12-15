import { useId, useState } from 'react';
import {
  Platform,
  type StyleProp,
  TextInput,
  type TextInputKeyPressEvent,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles, useTheme } from '@/shared/hooks';

import { FieldFrame } from '../internal/picker/FieldFrame';
import { PICKER_MESSAGES } from '../internal/picker/messages';
import { SelectedChips } from '../internal/picker/SelectedChips';
import { createPickerStyles } from '../internal/picker/styles.module';
import { webAriaProps } from '../internal/picker/webAria';
import { appendChips, splitDraft } from './chipDraft';

/**
 * Props of {@link ChipInput}. Same API as the web SDK `ChipInputProps`;
 * divergences: `className` → `style`; `id` → `nativeID` of the input.
 */
export type ChipInputProps = {
  value: string[];
  onChange: (next: string[]) => void;
  label?: string;
  placeholder?: string;
  helperText?: string;
  error?: string;
  /** `nativeID` of the inner input. Generated when omitted. */
  id?: string;
  /** Accessible name for the input when there is no visible `label`. */
  'aria-label'?: string;
  /** Keys that commit the current draft as a chip. Default: Enter, comma, Tab. */
  commitKeys?: string[];
  /** Lowercase + trim each chip + dedupe. Default: true. */
  normalize?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * Multi-value text input: type a value and press Enter (or comma / Tab) to
 * push a chip; Backspace on an empty input removes the last chip; leaving the
 * field commits the draft. Chips are removable {@link Tag}s named
 * `Remover {chip}`.
 *
 * Platform notes: on web every `commitKeys` entry is read from the key
 * events. On Android/iOS, Enter commits through `onSubmitEditing` (the field
 * keeps focus) and one-character keys such as `,` commit as soon as they are
 * typed, which also splits pasted text (`a, b` adds two chips); `Tab` has no
 * soft-keyboard equivalent.
 *
 * @example
 * <ChipInput label="Tags" value={tags} onChange={setTags} />
 */
export function ChipInput({
  value,
  onChange,
  label,
  placeholder = PICKER_MESSAGES.chipInputPlaceholder,
  helperText,
  error,
  id,
  'aria-label': ariaLabel,
  commitKeys = ['Enter', ',', 'Tab'],
  normalize = true,
  disabled = false,
  style,
  testID,
}: ChipInputProps) {
  const theme = useTheme();
  const styles = useStyles(createPickerStyles);
  const generatedId = useId();
  const [draft, setDraft] = useState('');
  const [focused, setFocused] = useState(false);
  const web = Platform.OS === 'web';

  function commit(drafts: string[], rest = ''): void {
    const next = appendChips(value, drafts, normalize);
    if (next !== value) {
      onChange(next);
    }
    setDraft(rest);
  }

  function handleChangeText(text: string): void {
    const { commit: parts, rest } = splitDraft(text, commitKeys);
    if (parts.length > 0) {
      commit(parts, rest);
    } else {
      setDraft(text);
    }
  }

  function handleKeyPress(event: TextInputKeyPressEvent): void {
    const { key } = event.nativeEvent;
    if (web && key.length > 1 && commitKeys.includes(key)) {
      event.preventDefault();
      commit([draft]);
    } else if (key === 'Backspace' && draft === '' && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <FieldFrame label={label} disabled={disabled} helperText={helperText} error={error} style={style}>
      <View
        testID={testID}
        style={[
          styles.field,
          focused && styles.fieldFocused,
          Boolean(error) && styles.fieldError,
          disabled && styles.fieldDisabled,
        ]}>
        <SelectedChips
          options={value.map((chip) => ({ value: chip, label: chip }))}
          disabled={disabled}
          onRemove={(chip) => onChange(value.filter((item) => item !== chip))}
        />
        <TextInput
          nativeID={id ?? generatedId}
          accessibilityLabel={label ?? ariaLabel}
          accessibilityHint={error ?? helperText}
          accessibilityState={{ disabled }}
          editable={!disabled}
          autoCapitalize="none"
          value={draft}
          placeholder={value.length === 0 ? placeholder : ''}
          placeholderTextColor={theme.colors.textMuted}
          submitBehavior="submit"
          onChangeText={handleChangeText}
          onKeyPress={handleKeyPress}
          onSubmitEditing={() => commitKeys.includes('Enter') && commit([draft])}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            commit([draft]);
          }}
          style={styles.input}
          {...webAriaProps({ 'aria-invalid': error ? true : undefined })}
        />
      </View>
    </FieldFrame>
  );
}
