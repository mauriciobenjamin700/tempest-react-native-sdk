import { Button } from '../../../shared/components/ui/Button';

import { defaultPickValue, type MaterialDatePickerMode } from './dateValue';

/** Props of {@link PickerPlaceholder}. */
export type PickerPlaceholderProps = {
  mode: MaterialDatePickerMode;
  min?: string;
  max?: string;
  /** Button label. Default `'Selecionar data'` / `'Selecionar horário'`. */
  label?: string;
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
  disabled,
  onChange,
}: PickerPlaceholderProps) {
  return (
    <Button
      variant="secondary"
      label={label ?? (mode === 'time' ? 'Selecionar horário' : 'Selecionar data')}
      disabled={disabled}
      onPress={() => onChange(defaultPickValue(mode, min, max))}
    />
  );
}
