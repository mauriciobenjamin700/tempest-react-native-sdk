import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '../../../hooks/useTheme';

/** Which move a {@link TransferArrow} draws. */
export type TransferArrowDirection = 'allToTarget' | 'toTarget' | 'toSource' | 'allToSource';

const PATHS: Record<TransferArrowDirection, string> = {
  allToTarget: 'M7 4v12M17 4v12M3 12l4 4 4-4M13 12l4 4 4-4',
  toTarget: 'M12 4v16M6 14l6 6 6-6',
  toSource: 'M12 20V4M6 10l6-6 6 6',
  allToSource: 'M7 20V8M17 20V8M3 12l4-4 4 4M13 12l4-4 4 4',
};

/**
 * Vector arrow of a transfer move button. Drawn with `react-native-svg`
 * instead of the Unicode double arrows (U+21CA, U+21C8), which some Android
 * system fonts lack and render as empty boxes. Hidden from assistive
 * technology: the button carries the name.
 */
export function TransferArrow({ direction }: { direction: TransferArrowDirection }) {
  const theme = useTheme();

  return (
    <View testID={`transfer-arrow-${direction}`} aria-hidden importantForAccessibility="no">
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Path
          d={PATHS[direction]}
          stroke={theme.colors.text}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
