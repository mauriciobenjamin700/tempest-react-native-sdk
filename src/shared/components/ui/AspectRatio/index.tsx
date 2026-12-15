import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewProps, type ViewStyle } from 'react-native';

import { useStyles } from '@/shared/hooks';
import { renderTextChildren } from '@/shared/utils';

import { createStyles } from './styles.module';

/**
 * Props of {@link AspectRatio}. Mirrors the web SDK `AspectRatioProps`;
 * `className` becomes `style`.
 */
export type AspectRatioProps = Omit<ViewProps, 'style'> & {
  /**
   * Width-to-height ratio. Pass `16 / 9` for widescreen, `1` for square,
   * `4 / 3` for SD video, `3 / 4` for portrait. Default `16 / 9`.
   * Non-positive or non-finite values fall back to the default.
   */
  ratio?: number;
  /** Content. Strings and numbers are wrapped in a themed `Text`; elements render as-is. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

const DEFAULT_RATIO = 16 / 9;

/**
 * Preserves a constant aspect ratio for media (images, video, embeds). The box
 * takes the full parent width and the inner content fills it through an
 * absolutely positioned layer, since React Native has no `.aspect > *` child
 * selector to stretch arbitrary children.
 *
 * Divergence from the web SDK: `className` becomes `style`; children are
 * wrapped in a fill layer instead of being stretched by CSS.
 *
 * @example
 * <AspectRatio ratio={16 / 9}>
 *   <Image src={cover} alt="Capa" style={{ width: '100%', height: '100%' }} />
 * </AspectRatio>
 */
export function AspectRatio({ ratio = DEFAULT_RATIO, children, style, ...rest }: AspectRatioProps) {
  const styles = useStyles(createStyles);
  const safeRatio = Number.isFinite(ratio) && ratio > 0 ? ratio : DEFAULT_RATIO;

  return (
    <View style={[styles.box, { aspectRatio: safeRatio }, style]} {...rest}>
      <View style={styles.fill}>{renderTextChildren(children, styles.text)}</View>
    </View>
  );
}
