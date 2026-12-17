import type { ReactNode } from 'react';
import type { ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { renderTextChildren } from '../../../utils/renderTextChildren';

import { themedTextWrap } from '../internal/themedTextWrap';

export type SafeAreaEdge = 'top' | 'right' | 'bottom' | 'left';

/**
 * Props of {@link SafeArea}. Same as the web SDK; `className` and the HTML
 * attributes become `ViewProps`.
 *
 * Platform divergence: `inline` (CSS `display: contents` on the web) has no
 * React Native equivalent. It is accepted for API parity and the insets are
 * still applied as padding of a regular view.
 */
export type SafeAreaProps = ViewProps & {
  /** Edges to pad. Default all four. */
  edges?: SafeAreaEdge[];
  /** Web-only layout hint, see the type docs. */
  inline?: boolean;
  children?: ReactNode;
};

const ALL_EDGES: SafeAreaEdge[] = ['top', 'right', 'bottom', 'left'];

/**
 * Pads its content by the device safe-area insets (notch, status bar, home
 * indicator, Android navigation bar) on the chosen edges. Built on
 * `react-native-safe-area-context`'s native `SafeAreaView`, so rotation needs
 * no JS round-trip; it requires a `SafeAreaProvider` above it, which
 * `TempestProvider` and Expo Router already mount. On web under Expo Router
 * the insets are zero. Plain-text children are wrapped in the theme's body
 * text.
 *
 * @example
 * <SafeArea edges={['top']}>
 *   <AppBar title="Perfil" />
 * </SafeArea>
 */
export function SafeArea({
  edges = ALL_EDGES,
  inline: _inline,
  children,
  ...props
}: SafeAreaProps) {
  return (
    <SafeAreaView edges={edges} {...props}>
      {renderTextChildren(children, themedTextWrap)}
    </SafeAreaView>
  );
}
