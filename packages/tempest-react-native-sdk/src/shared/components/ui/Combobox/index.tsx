import { type ComponentRef, useId, useRef } from 'react';
import { type TextInput, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { PICKER_MESSAGES } from '../../../../services/i18n/messages/picker';
import { useTempestText } from '../../../../services/i18n/useTempestText';

import { CaretIcon } from '../internal/picker/CaretIcon';
import { comboboxAria } from '../internal/picker/comboboxAria';
import { FieldFrame } from '../internal/picker/FieldFrame';
import { defaultPickerFilter } from '../internal/picker/foldText';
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
 * Option values may be strings or numbers; `onChange` gets the option's own
 * value. Default texts: `tempest.picker.*` in the `I18nProvider` catalog.
 * Divergences: see {@link ComboboxProps}.
 *
 * @example
 * <Combobox label="Cidade" options={cities} value={city} onChange={setCity} />
 */
export function Combobox<V extends string | number = string>({
  options,
  value,
  onChange,
  label,
  placeholder,
  helperText,
  error,
  required = false,
  disabled = false,
  filter = defaultPickerFilter,
  emptyMessage,
  portal = true,
  style,
  testID,
  locale,
}: ComboboxProps<V>) {
  const text = useTempestText(PICKER_MESSAGES, locale);
  const placeholderText = placeholder ?? text.t('tempest.picker.placeholder');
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
  const frame = { label, required, disabled, helperText, error, messageID: messageId, style };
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
      emptyMessage={emptyMessage ?? text.t('tempest.picker.empty')}
    />
  );

  return (
    <FieldFrame {...frame} raised={picker.open}>
      <View ref={anchorRef} style={styles.anchor}>
        {web ? (
          <View testID={testID} {...fieldPress} style={fieldStyle}>
            <PickerInput
              ref={inputRef}
              role="combobox"
              picker={picker}
              nativeID={id}
              accessibilityLabel={label}
              placeholder={placeholderText}
              disabled={disabled}
              value={picker.open ? picker.query : selectedLabel}
              webAria={comboboxAria(listId, picker, Boolean(error), describedBy, required)}
            />
            <CaretIcon color={theme.colors.textMuted} />
          </View>
        ) : (
          <PickerTrigger
            testID={testID}
            accessibilityLabel={label}
            accessibilityHint={error ?? helperText}
            text={selectedLabel}
            placeholder={placeholderText}
            expanded={picker.open}
            disabled={disabled}
            onPress={() => picker.openList()}
            style={Boolean(error) && styles.fieldError}
          />
        )}
        <PickerOverlay
          picker={picker}
          anchorRef={anchorRef}
          portal={portal} locale={locale}
          title={label}
          header={<PickerSheetSearch picker={picker} label={label} locale={locale} />}>
          {list}
        </PickerOverlay>
      </View>
    </FieldFrame>
  );
}
