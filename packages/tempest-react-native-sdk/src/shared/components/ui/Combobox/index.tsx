import { type ComponentRef, useId, useRef } from 'react';
import { type TextInput, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';

import { CaretIcon } from '../internal/picker/CaretIcon';
import { comboboxAria } from '../internal/picker/comboboxAria';
import { FieldFrame } from '../internal/picker/FieldFrame';
import { defaultPickerFilter } from '../internal/picker/foldText';
import { PICKER_MESSAGES } from '../internal/picker/messages';
import { OptionList } from '../internal/picker/OptionList';
import { PickerInput } from '../internal/picker/PickerInput';
import { PickerOverlay } from '../internal/picker/PickerOverlay';
import { PickerSheetSearch } from '../internal/picker/PickerSheetSearch';
import { PickerTrigger } from '../internal/picker/PickerTrigger';
import { createPickerStyles } from '../internal/picker/styles.module';
import { useFieldPress } from '../internal/picker/useFieldPress';
import { usePickerState } from '../internal/picker/usePickerState';
import { isWebPicker } from '../internal/picker/webAria';
import type { ComboboxProps } from './types';

/**
 * Text input with a filterable list of options. Choosing an option fires
 * `onChange(value)`; typing filters the list (accent-insensitive by default).
 *
 * - **Web:** the field is the `role="combobox"` input (`aria-autocomplete`,
 *   `aria-controls`, `aria-activedescendant`) with the list anchored under it.
 *   ArrowUp/ArrowDown move, Enter chooses, Escape closes, Tab leaves.
 * - **Android/iOS:** the field is a `combobox` trigger showing the chosen
 *   label; pressing it opens a bottom sheet with a search box and the list.
 *
 * Default texts are the PT-BR ones of the web SDK (the `I18nProvider` catalog
 * is not read yet).
 * Divergences: see {@link ComboboxProps}.
 *
 * @example
 * <Combobox label="Cidade" options={cities} value={city} onChange={setCity} />
 */
export function Combobox({
  options,
  value,
  onChange,
  label,
  placeholder = PICKER_MESSAGES.placeholder,
  helperText,
  error,
  disabled = false,
  filter = defaultPickerFilter,
  emptyMessage = PICKER_MESSAGES.empty,
  portal = true,
  style,
  testID,
}: ComboboxProps) {
  const theme = useTheme();
  const styles = useStyles(createPickerStyles);
  const id = useId();
  const listId = `${id}-listbox`;
  const messageId = `${id}-message`;
  const describedBy = error || helperText ? messageId : undefined;
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const anchorRef = useRef<ComponentRef<typeof View>>(null);
  const web = isWebPicker();
  const picker = usePickerState({
    options,
    filter,
    disabled,
    closeOnCommit: true,
    onCommit: (option) => {
      onChange(option.value);
      if (web) {
        inputRef.current?.focus();
      }
    },
  });
  const selectedLabel = options.find((option) => option.value === value)?.label ?? '';

  const fieldPress = useFieldPress(() => {
    inputRef.current?.focus();
    picker.openList();
  }, disabled);
  const frame = { label, disabled, helperText, error, messageID: messageId, style };
  const fieldStyle = [
    styles.field,
    picker.open && styles.fieldFocused,
    Boolean(error) && styles.fieldError,
    disabled && styles.fieldDisabled,
  ];

  const list = (
    <OptionList
      id={listId}
      label={label}
      options={picker.filtered}
      activeIndex={picker.activeIndex}
      isSelected={(option) => option.value === value}
      onPick={picker.commit}
      onActivate={picker.activateByHover}
      emptyMessage={emptyMessage}
    />
  );

  return (
    <FieldFrame {...frame} raised={picker.open}>
      <View ref={anchorRef} style={styles.anchor}>
        {web ? (
          <View
            testID={testID}
            {...fieldPress}
            style={fieldStyle}>
            <PickerInput
              ref={inputRef}
              role="combobox"
              picker={picker}
              nativeID={id}
              accessibilityLabel={label}
              placeholder={placeholder}
              disabled={disabled}
              value={picker.open ? picker.query : selectedLabel}
              webAria={comboboxAria(listId, picker, Boolean(error), describedBy)}
            />
            <CaretIcon color={theme.colors.textMuted} />
          </View>
        ) : (
          <PickerTrigger
            testID={testID}
            accessibilityLabel={label}
            accessibilityHint={error ?? helperText}
            text={selectedLabel}
            placeholder={placeholder}
            expanded={picker.open}
            disabled={disabled}
            onPress={() => picker.openList()}
            style={Boolean(error) && styles.fieldError}
          />
        )}
        <PickerOverlay
          picker={picker}
          anchorRef={anchorRef}
          portal={portal}
          title={label}
          header={<PickerSheetSearch picker={picker} label={label} />}>
          {list}
        </PickerOverlay>
      </View>
    </FieldFrame>
  );
}
