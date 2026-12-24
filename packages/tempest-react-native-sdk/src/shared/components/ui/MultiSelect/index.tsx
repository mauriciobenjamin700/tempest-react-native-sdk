import { type ComponentRef, useId, useRef } from 'react';
import { type TextInput, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { PICKER_MESSAGES } from '../../../../services/i18n/messages/picker';
import { useTempestText } from '../../../../services/i18n/useTempestText';

import { comboboxAria } from '../internal/picker/comboboxAria';
import { FieldFrame } from '../internal/picker/FieldFrame';
import { defaultPickerFilter } from '../internal/picker/foldText';
import { OptionList } from '../internal/picker/OptionList';
import { PickerInput } from '../internal/picker/PickerInput';
import { PickerOverlay } from '../internal/picker/PickerOverlay';
import { PickerSheetSearch } from '../internal/picker/PickerSheetSearch';
import { PickerTrigger } from '../internal/picker/PickerTrigger';
import { SelectedChips } from '../internal/picker/SelectedChips';
import { createPickerStyles } from '../internal/picker/styles.module';
import { useFieldPress } from '../internal/picker/useFieldPress';
import { usePickerState } from '../internal/picker/usePickerState';
import { isWebPicker } from '../internal/picker/webAria';
import type { MultiSelectProps } from './types';
import { useMultiSelectValue } from './useMultiSelectValue';

/**
 * Filterable picker of many options, shown as removable chips. Choosing toggles
 * an option, `maxItems` caps it, Backspace on an empty query drops the last chip.
 *
 * - **Web:** the chips sit next to a `role="combobox"` input with the
 *   `aria-multiselectable` listbox anchored under it; ArrowUp/ArrowDown move,
 *   Enter toggles, Escape closes, Tab leaves.
 * - **Android/iOS:** pressing the field opens a bottom sheet with a search box
 *   and the list, which stays open while toggling.
 *
 * @example
 * <MultiSelect label="Tags" options={tags} value={selected} onChange={setSelected} maxItems={3} />
 */
export function MultiSelect<V extends string | number = string>({
  options,
  value,
  onChange,
  label,
  placeholder,
  helperText,
  error,
  required = false,
  disabled = false,
  maxItems,
  filter = defaultPickerFilter,
  emptyMessage,
  portal = true,
  style,
  testID,
  locale,
}: MultiSelectProps<V>) {
  const text = useTempestText(PICKER_MESSAGES, locale);
  const shown = value.length === 0 ? (placeholder ?? text.t('tempest.picker.placeholder')) : '';
  const styles = useStyles(createPickerStyles);
  const id = useId();
  const listId = `${id}-listbox`;
  const messageId = `${id}-message`;
  const describedBy = error || helperText ? messageId : undefined;
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const anchorRef = useRef<ComponentRef<typeof View>>(null);
  const web = isWebPicker();
  const selection = useMultiSelectValue(options, value, onChange, maxItems);
  const picker = usePickerState({
    options,
    filter,
    disabled,
    closeOnCommit: false,
    isDisabled: selection.isDisabled,
    onCommit: (option) => {
      selection.toggle(option.value);
      if (web) {
        inputRef.current?.focus();
      }
    },
  });
  const onKey = (key: string): void => {
    if (key === 'Backspace' && picker.query === '' && value.length > 0) {
      selection.remove(value[value.length - 1]);
    }
  };
  const fieldPress = useFieldPress(() => {
    if (web) {
      inputRef.current?.focus();
    }
    picker.openList();
  }, disabled);
  const frame = { label, required, disabled, helperText, error, messageID: messageId, style };
  const fieldStyle = [
    styles.field,
    picker.open && web && styles.fieldFocused,
    Boolean(error) && styles.fieldError,
    disabled && styles.fieldDisabled,
  ];
  return (
    <FieldFrame {...frame} raised={picker.open}>
      <View ref={anchorRef} style={styles.anchor}>
        <View testID={testID} {...fieldPress} style={fieldStyle}>
          <SelectedChips options={selection.selectedOptions} disabled={disabled} onRemove={selection.remove} locale={locale} />
          {web ? (
            <PickerInput
              ref={inputRef}
              role="combobox"
              picker={picker}
              nativeID={id}
              accessibilityLabel={label}
              placeholder={shown}
              disabled={disabled}
              onKey={onKey}
              webAria={comboboxAria(listId, picker, Boolean(error), describedBy, required)}
            />
          ) : (
            <PickerTrigger
              accessibilityLabel={label}
              accessibilityHint={error ?? helperText}
              placeholder={shown}
              expanded={picker.open}
              disabled={disabled}
              onPress={() => picker.openList()}
              style={[styles.fieldBare, styles.triggerInline]}
            />
          )}
        </View>
        <PickerOverlay
          picker={picker}
          anchorRef={anchorRef}
          portal={portal} locale={locale}
          title={label}
          header={<PickerSheetSearch ref={inputRef} picker={picker} label={label} onKey={onKey} locale={locale} />}>
          <OptionList
            id={listId}
            label={label}
            multiple
            options={picker.filtered}
            activeIndex={picker.activeIndex}
            emptyMessage={emptyMessage ?? text.t('tempest.picker.empty')}
            isSelected={(option) => selection.selected.has(option.value)}
            isDisabled={selection.isDisabled}
            onPick={picker.commit}
            onActivate={picker.activateByHover}
          />
        </PickerOverlay>
      </View>
    </FieldFrame>
  );
}
