import type { ReactNode } from 'react';
import { Text, type TextProps } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { createStyles } from './styles.module';

/**
 * Props for {@link ErrorText}.
 *
 * Mirrors the web SDK `ErrorTextProps`, with React Native `TextProps` in
 * place of `<p>` HTML attributes (`className` becomes `style`).
 */
export type ErrorTextProps = TextProps & {
  /** The error message. When empty, the component renders nothing. */
  children?: ReactNode;
};

/**
 * Renders a form-field error message announced to assistive technologies.
 *
 * Renders `null` when there are no children, so it can be placed
 * unconditionally below a field and only appears when an error is present.
 * The web `<p role="alert">` maps to `accessibilityRole="alert"` plus a polite
 * live region, which react-native-web turns back into `role="alert"` and
 * Android/iOS screen readers announce on change. Colored with the theme
 * `danger` token.
 *
 * @param props - {@link ErrorTextProps}.
 * @returns The alert text, or `null` when there is no message.
 */
export function ErrorText({ children, style, ...rest }: ErrorTextProps) {
  const styles = useStyles(createStyles);

  if (
    children === null ||
    children === undefined ||
    children === false ||
    children === ''
  ) {
    return null;
  }

  return (
    <Text
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.text, style]}
      {...rest}>
      {children}
    </Text>
  );
}
