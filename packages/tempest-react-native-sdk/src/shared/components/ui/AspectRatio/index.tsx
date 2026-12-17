import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';
import { type StyleProp, View, type ViewProps, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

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

type StyledChildProps = {
  style?: StyleProp<unknown> | ((state: unknown) => StyleProp<unknown>);
};

/**
 * Preserves a constant aspect ratio for media (images, video, embeds). The box
 * takes the full parent width and stretches each direct element child (except
 * `Fragment`) to `100%` width and height inside an absolutely positioned fill
 * layer, letting the child's own `style` (including function styles) win.
 *
 * Divergence from the web SDK: `className` becomes `style`; React Native has no
 * `.aspect > *` CSS selector, so direct element children are cloned with
 * `{ width: '100%', height: '100%' }` before their own `style`, while loose
 * text and `Fragment` contents are not stretched.
 *
 * @example
 * <AspectRatio ratio={16 / 9}>
 *   <Image src={cover} alt="Capa" />
 * </AspectRatio>
 */
export function AspectRatio({ ratio = DEFAULT_RATIO, children, style, ...rest }: AspectRatioProps) {
  const styles = useStyles(createStyles);
  const safeRatio = Number.isFinite(ratio) && ratio > 0 ? ratio : DEFAULT_RATIO;
  const stretchedChildren = Children.map(children, (child) => {
    if (!isValidElement<StyledChildProps>(child) || child.type === Fragment) {
      return child;
    }

    const childStyle = child.props.style;
    const mergedStyle =
      typeof childStyle === 'function'
        ? (state: unknown) => [styles.child, childStyle(state)]
        : [styles.child, childStyle];

    return cloneElement(child as ReactElement<StyledChildProps>, { style: mergedStyle });
  });

  return (
    <View style={[styles.box, { aspectRatio: safeRatio }, style]} {...rest}>
      <View style={styles.fill}>{renderTextChildren(stretchedChildren, styles.text)}</View>
    </View>
  );
}
