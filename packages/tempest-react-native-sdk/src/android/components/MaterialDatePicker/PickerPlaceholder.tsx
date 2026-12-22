import { MATERIAL_DATE_PICKER_MESSAGES } from '../../../services/i18n/messages/materialDatePicker';
import { type TempestLocale, useTempestText } from '../../../services/i18n/useTempestText';
import { Button } from '../../../shared/components/ui/Button';

import { defaultPickValue, type MaterialDatePickerMode } from './dateValue';

/** Props of {@link PickerPlaceholder}. */
export type PickerPlaceholderProps = {
  mode: MaterialDatePickerMode;
  min?: string;
  max?: string;
  /** Button label. Default `tempest.materialDatePicker.selectDate` / `.selectTime`. */
  label?: string;
  /** The picker's raw `locale` prop. */
  locale?: TempestLocale;
  disabled: boolean;
  onChange: (value: string) => void;
};

/**
 * Empty-state button of `MaterialDatePicker`. Pressing it fills the field
 * with {@link defaultPickValue} (today, or the current `HH:mm`), which mounts
 * the Compose picker on a real selection.
 *
 * @param props - {@link PickerPlaceholderProps}.
 */
export function PickerPlaceholder({
  mode,
  min,
  max,
  label,
  locale,
  disabled,
  onChange,
}: PickerPlaceholderProps) {
  const text = useTempestText(MATERIAL_DATE_PICKER_MESSAGES, locale);
  return (
    <Button
      variant="secondary"
      label={
        label ??
        text.t(mode === 'time' ? 'tempest.materialDatePicker.selectTime' : 'tempest.materialDatePicker.selectDate')
      }
      disabled={disabled}
      onPress={() => onChange(defaultPickValue(mode, min, max))}
    />
  );
}
