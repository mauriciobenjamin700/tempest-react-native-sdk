import type { ComponentRef, Ref } from 'react';
import type { TextInput } from 'react-native';

import { useStyles } from '../../../../hooks/useStyles';
import { PICKER_MESSAGES } from '../../../../../services/i18n/messages/picker';
import { type TempestLocale, useTempestText } from '../../../../../services/i18n/useTempestText';

import { PickerInput, type PickerInputProps } from './PickerInput';
import { createPickerStyles } from './styles.module';

/** Props of {@link PickerSheetSearch}. */
export type PickerSheetSearchProps = {
  picker: PickerInputProps['picker'];
  /** Field label, used to name the search box (`tempest.picker.searchIn`, `Buscar em {label}`). */
  label?: string;
  ref?: Ref<ComponentRef<typeof TextInput>>;
  onKey?: (key: string) => void;
  /** The field's raw `locale` prop. */
  locale?: TempestLocale;
};

/**
 * The auto-focused search box at the top of the native picker sheet of
 * `Combobox` and `MultiSelect` (`role="searchbox"`, placeholder
 * `tempest.picker.search`; without a label it is named `tempest.picker.searchOption`).
 *
 * @param props - {@link PickerSheetSearchProps}.
 * @returns The search input.
 */
export function PickerSheetSearch({ picker, label, ref, onKey, locale }: PickerSheetSearchProps) {
  const styles = useStyles(createPickerStyles);
  const text = useTempestText(PICKER_MESSAGES, locale);

  return (
    <PickerInput
      ref={ref}
      role="searchbox"
      picker={picker}
      autoFocus
      accessibilityLabel={
        label ? text.t('tempest.picker.searchIn', { label }) : text.t('tempest.picker.searchOption')
      }
      placeholder={text.t('tempest.picker.search')}
      onKey={onKey}
      style={styles.sheetSearch}
    />
  );
}
