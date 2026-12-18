import { View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { useRovingOptions } from '../internal/useRovingOptions';
import { PageButton } from './PageButton';
import { createStyles } from './styles.module';

/** Props of {@link PageSizes}. */
export type PageSizesProps = {
  sizes: number[];
  pageSize?: number;
  label: string;
  optionLabel: (size: number) => string;
  onPageSizeChange: (size: number) => void;
};

/**
 * Radio group of page-size chips with roving tabindex and arrow/Space
 * keyboard support on web.
 *
 * @returns The radiogroup container.
 */
export function PageSizes({
  sizes,
  pageSize,
  label,
  optionLabel,
  onPageSizeChange,
}: PageSizesProps) {
  const styles = useStyles(createStyles);
  const selectedIndex = pageSize === undefined ? -1 : sizes.indexOf(pageSize);
  const getOptionProps = useRovingOptions({
    count: sizes.length,
    selectedIndex,
    selectOnArrow: true,
    onSelect: (index) => {
      const size = sizes[index];
      if (size !== undefined) onPageSizeChange(size);
    },
  });

  return (
    <View role="radiogroup" accessibilityLabel={label} style={styles.sizes}>
      {sizes.map((size, index) => (
        <PageButton
          key={size}
          role="radio"
          text={optionLabel(size)}
          active={size === pageSize}
          onPress={() => onPageSizeChange(size)}
          rovingProps={getOptionProps(index)}
        />
      ))}
    </View>
  );
}
