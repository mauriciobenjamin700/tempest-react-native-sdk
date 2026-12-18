import { type ComponentRef, useId, useRef } from 'react';
import { View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { FieldFrame } from '../internal/picker/FieldFrame';
import { OptionList, pickerOptionId } from '../internal/picker/OptionList';
import { PickerOverlay } from '../internal/picker/PickerOverlay';
import { PickerTrigger } from '../internal/picker/PickerTrigger';
import { createPickerStyles } from '../internal/picker/styles.module';
import { usePickerState } from '../internal/picker/usePickerState';
import { useTriggerKeys } from '../internal/picker/useTriggerKeys';
import { isWebPicker, webAriaProps } from '../internal/picker/webAria';
import type { SelectFieldProps, SelectProps } from './types';
import { useSelectValue } from './useSelectValue';

/**
 * Single-choice picker, the React Native counterpart of the web SDK native
 * `<select>` wrapper, with the same `options`, `placeholder`, `clearable`,
 * `caretIcon` and the three variants:
 *
 * - `"field"` (default) — label, control, helper text and error slot.
 * - `"chip"` — the control alone, sized to its content, for a settings row.
 * - `"bare"` — the mechanism without border, background or height.
 *
 * The list opens in a bottom sheet on Android/iOS and under the control on
 * web, always in a portal (like the browser popup of a native `<select>`, so
 * a `ListTile` or a `ScrollView` never covers or clips it), where focus stays on the `role="combobox"` control
 * (`aria-activedescendant`) and the keyboard follows the APG select-only
 * combobox (Enter/Space/arrows open and choose, Escape closes, Tab leaves).
 *
 * Divergences: see {@link SelectBaseProps} (`onChange(value)`, no `<option>`
 * children). A controlled `value` with no matching option shows the
 * placeholder instead of falling back to the first option as HTML does.
 *
 * @example
 * <Select label="Estado" options={states} placeholder="Selecione" onChange={setState} />
 *
 * @example
 * <ListTile title="Idioma" trailing={<Select variant="chip" aria-label="Idioma" options={langs} />} />
 */
export function Select(props: SelectProps) {
  const {
    placeholder,
    disabled = false,
    required = false,
    caretIcon,
    id,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    containerStyle,
    style,
    testID,
  } = props as SelectFieldProps;
  const variant: SelectProps['variant'] = props.variant ?? 'field';
  const { label, helperText, error } = props as SelectFieldProps;
  const styles = useStyles(createPickerStyles);
  const uid = useId();
  const listId = `${uid}-listbox`;
  const messageId = `${uid}-message`;
  const describedBy = variant === 'field' && (error || helperText) ? messageId : undefined;
  const triggerRef = useRef<ComponentRef<typeof View>>(null);
  const anchorRef = useRef<ComponentRef<typeof View>>(null);
  const web = isWebPicker();
  const { entries, current, selectedIndex, choose } = useSelectValue(props);
  const picker = usePickerState({
    options: entries,
    closeOnCommit: true,
    disabled,
    initialActiveIndex: Math.max(0, selectedIndex),
    onCommit: (option) => {
      choose(String(option.value));
      if (web) {
        triggerRef.current?.focus();
      }
    },
  });
  const name = ariaLabel ?? label;

  const { handleKeyDown, handlePress } = useTriggerKeys(picker);

  const control = (
    <View ref={anchorRef} style={styles.anchor}>
      <PickerTrigger
        ref={triggerRef}
        nativeID={id}
        testID={testID}
        accessibilityLabel={name}
        labelledBy={ariaLabelledBy}
        accessibilityHint={error ?? helperText}
        text={placeholder !== undefined && current === '' ? '' : (entries[selectedIndex]?.label ?? '')}
        placeholder={placeholder}
        expanded={picker.open}
        disabled={disabled}
        caretIcon={caretIcon}
        onPress={handlePress}
        onKeyDown={web ? handleKeyDown : undefined}
        onBlur={web ? picker.scheduleClose : undefined}
        webAria={webAriaProps({
          'aria-controls': listId,
          'aria-haspopup': 'listbox',
          'aria-invalid': error ? true : undefined,
          'aria-required': required || undefined,
          'aria-describedby': describedBy,
          'aria-activedescendant':
            picker.open && entries.length > 0 ? pickerOptionId(listId, picker.activeIndex) : undefined,
        })}
        style={[
          variant === 'chip' && styles.fieldChip,
          variant === 'bare' && styles.fieldBare,
          Boolean(error) && styles.fieldError,
          style,
        ]}
      />
      <PickerOverlay picker={picker} anchorRef={anchorRef} title={name}>
        <OptionList
          id={listId}
          label={name}
          options={entries}
          activeIndex={picker.activeIndex}
          isSelected={(option) => String(option.value) === current}
          onPick={picker.commit}
          onActivate={picker.activateByHover}
        />
      </PickerOverlay>
    </View>
  );

  if (variant !== 'field') {
    return (
      <View style={[containerStyle, picker.open && styles.frameOpen]}>{control}</View>
    );
  }

  return (
    <FieldFrame
      label={label}
      required={required}
      disabled={disabled}
      helperText={helperText}
      error={error}
      messageID={messageId}
      raised={picker.open}
      style={containerStyle}>
      {control}
    </FieldFrame>
  );
}
