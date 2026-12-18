import { Tag } from '../../Tag';
import { removeChipLabel } from './messages';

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
};

/**
 * The chips of `MultiSelect` and `ChipInput`, as removable {@link Tag} chips whose
 * remove button is named `Remover {label}` like the web SDK. A disabled field
 * renders the chips without the remove button.
 *
 * @param props - {@link SelectedChipsProps}.
 * @returns One chip per selected option.
 */
export function SelectedChips({ options, disabled, onRemove }: SelectedChipsProps) {
  return options.map((option) => (
    <Tag
      key={option.value}
      size="sm"
      variant="primary"
      removeLabel={removeChipLabel(option.label)}
      onRemove={disabled ? undefined : () => onRemove(option.value)}>
      {option.label}
    </Tag>
  ));
}
