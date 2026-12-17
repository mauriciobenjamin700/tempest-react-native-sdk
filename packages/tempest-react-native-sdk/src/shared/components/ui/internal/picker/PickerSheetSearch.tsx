import type { ComponentRef, Ref } from 'react';
import type { TextInput } from 'react-native';

import { useStyles } from '../../../../hooks/useStyles';

import { PICKER_MESSAGES, sheetSearchLabel } from './messages';
import { PickerInput, type PickerInputProps } from './PickerInput';
import { createPickerStyles } from './styles.module';

/** Props of {@link PickerSheetSearch}. */
export type PickerSheetSearchProps = {
  picker: PickerInputProps['picker'];
  /** Field label, used to name the search box (`Buscar em {label}`). */
  label?: string;
  ref?: Ref<ComponentRef<typeof TextInput>>;
  onKey?: (key: string) => void;
};

/**
 * The auto-focused search box at the top of the native picker sheet of
 * `Combobox` and `MultiSelect` (`role="searchbox"`, PT-BR placeholder).
 *
 * @param props - {@link PickerSheetSearchProps}.
 * @returns The search input.
 */
export function PickerSheetSearch({ picker, label, ref, onKey }: PickerSheetSearchProps) {
  const styles = useStyles(createPickerStyles);

  return (
    <PickerInput
      ref={ref}
      role="searchbox"
      picker={picker}
      autoFocus
      accessibilityLabel={sheetSearchLabel(label)}
      placeholder={PICKER_MESSAGES.search}
      onKey={onKey}
      style={styles.sheetSearch}
    />
  );
}
