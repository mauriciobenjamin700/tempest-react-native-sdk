import { PICKER_MESSAGES } from '../../../../../services/i18n/messages/picker';
import { type TempestLocale, useTempestText } from '../../../../../services/i18n/useTempestText';

import { Tag } from '../../Tag';

/** A chip: the value reported on removal and the text shown. */
export type ChipItem = {
  value: string;
  label: string;
};

/** Props of {@link SelectedChips}. */
export type SelectedChipsProps = {
  options: ChipItem[];
  disabled: boolean;
  onRemove: (value: string) => void;
  /** Language of the remove buttons' names (`tempest.picker.remove`); pass the field's raw `locale` prop. */
  locale?: TempestLocale;
};

/**
 * The chips of `MultiSelect` and `ChipInput`, as removable {@link Tag} chips whose
 * remove button is named `tempest.picker.remove` (`Remover {label}`) like the web SDK. A disabled field
 * renders the chips without the remove button.
 *
 * @param props - {@link SelectedChipsProps}.
 * @returns One chip per selected option.
 */
export function SelectedChips({ options, disabled, onRemove, locale }: SelectedChipsProps) {
  const text = useTempestText(PICKER_MESSAGES, locale);
  return options.map((option) => (
    <Tag
      key={option.value}
      size="sm"
      variant="primary"
      removeLabel={text.t('tempest.picker.remove', { label: option.label })}
      onRemove={disabled ? undefined : () => onRemove(option.value)}>
      {option.label}
    </Tag>
  ));
}
