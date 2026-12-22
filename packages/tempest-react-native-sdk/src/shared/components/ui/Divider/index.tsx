import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { createStyles } from './styles.module';

/** Margin around the line along its cross axis. */
export type DividerSpacing = 'none' | 'sm' | 'md' | 'lg';
/** Direction of the line. */
export type DividerOrientation = 'horizontal' | 'vertical';
/** Line style. */
export type DividerVariant = 'solid' | 'dashed';
/** Position of the `label` along a horizontal divider. */
export type DividerAlign = 'start' | 'center' | 'end';

/**
 * Props of {@link Divider}. Same API as the web SDK `DividerProps`
 * (`orientation`, `variant`, `label`, `align`).
 *
 * Platform divergences: `className` → `style`; `spacing` is a native
 * addition (the web margin is fixed by CSS).
 */
export type DividerProps = {
  /** Direction. A vertical divider stretches to the height of its row. Default `'horizontal'`. */
  orientation?: DividerOrientation;
  /** Line style; `dashed` uses `borderStrong`. Default `'solid'`. */
  variant?: DividerVariant;
  /** Text or node centered between two lines (horizontal only). Text is wrapped in a `Text`. */
  label?: ReactNode;
  /** Where `label` sits. Default `'center'`. */
  align?: DividerAlign;
  /** Margin on both sides of the line (vertical margin when horizontal). Default `'md'`. */
  spacing?: DividerSpacing;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

type Styles = ReturnType<typeof createStyles>;

type LineProps = {
  styles: Styles;
  vertical: boolean;
  dashed: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  orientation?: DividerOrientation;
};

/**
 * One line. Dashed lines clip a 2px dashed box to 1px, because iOS does not
 * draw `borderStyle: 'dashed'` on a single side. With `orientation`, the
 * line itself carries the separator semantics.
 */
function Line({ styles, vertical, dashed, style, testID, orientation }: LineProps) {
  const a11y = orientation ? ({ role: 'separator', 'aria-orientation': orientation } as const) : {};
  if (!dashed) {
    return <View {...a11y} testID={testID} style={[vertical ? styles.vertical : styles.horizontal, style]} />;
  }
  return (
    <View {...a11y} testID={testID} style={[vertical ? styles.clipVertical : styles.clipHorizontal, style]}>
      <View
        testID={testID ? `${testID}-dash` : undefined}
        style={vertical ? styles.dashVertical : styles.dashHorizontal}
      />
    </View>
  );
}

/**
 * Visual separator between blocks (horizontal) or inline items (vertical).
 * With `label`, the horizontal line splits around it, e.g. "ou" between two
 * sign-in options.
 *
 * Accessibility: `role="separator"` with `aria-orientation`, which
 * react-native-web renders as a real separator. On iOS and Android a bare
 * line is not focusable, so screen readers skip it; a `label` is read as
 * plain text.
 *
 * @example
 * <Divider label="ou" />
 * <Row><Text>A</Text><Divider orientation="vertical" spacing="sm" /><Text>B</Text></Row>
 */
export function Divider({
  orientation = 'horizontal',
  variant = 'solid',
  label,
  align = 'center',
  spacing = 'md',
  style,
  testID,
}: DividerProps) {
  const styles = useStyles(createStyles);
  const vertical = orientation === 'vertical';
  const dashed = variant === 'dashed';
  const margin = styles[`${vertical ? 'inline' : 'spacing'}_${spacing}`];
  const common = { styles, dashed, vertical: false };

  if (vertical || label == null || label === false || label === '') {
    return (
      <Line {...common} vertical={vertical} orientation={orientation} testID={testID} style={[margin, style]} />
    );
  }

  return (
    <View role="separator" aria-orientation="horizontal" testID={testID} style={[styles.labelled, margin, style]}>
      <Line {...common} style={align === 'start' ? styles.fixed : styles.grow} testID={testID && `${testID}-before`} />
      {renderTextChildren(label, styles.label)}
      <Line {...common} style={align === 'end' ? styles.fixed : styles.grow} testID={testID && `${testID}-after`} />
    </View>
  );
}
