import type { ReactNode } from 'react';
import { Platform, Pressable, Text } from 'react-native';

import { renderTextChildren } from '../../../utils/renderTextChildren';

import { themedTextWrap } from '../internal/themedTextWrap';
import { BackIcon } from './BackIcon';
import type { createStyles } from './styles.module';

/**
 * Fallback of `onBack`: pops the browser history on web, does nothing on
 * native (there is no history to pop).
 */
function defaultBack(): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.history.back();
  }
}

type AppBarLeadingProps = {
  leading?: ReactNode;
  showBack: boolean;
  onBack?: () => void;
  backLabel: string;
  backIcon?: ReactNode;
  brand?: ReactNode;
  hasTitle: boolean;
  inkColor: string;
  styles: ReturnType<typeof createStyles>;
};

/**
 * Leading slot of {@link AppBar}: custom `leading` node, or the back button
 * and `brand`.
 *
 * @internal
 */
export function AppBarLeading({
  leading,
  showBack,
  onBack,
  backLabel,
  backIcon,
  brand,
  hasTitle,
  inkColor,
  styles,
}: AppBarLeadingProps) {
  if (leading != null) {
    return <>{renderTextChildren(leading, themedTextWrap)}</>;
  }

  const canGoBack = onBack !== undefined || Platform.OS === 'web';
  const backContent =
    backIcon != null ? (
      renderTextChildren(backIcon, (text) => <Text style={{ color: inkColor }}>{text}</Text>)
    ) : (
      <BackIcon color={inkColor} />
    );

  return (
    <>
      {showBack && canGoBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          hitSlop={4}
          onPress={onBack ?? defaultBack}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
          {backContent}
        </Pressable>
      ) : null}
      {brand
        ? renderTextChildren(brand, (text) => (
            <Text
              numberOfLines={1}
              style={[styles.brand, !hasTitle && styles.brandShrink, { color: inkColor }]}>
              {text}
            </Text>
          ))
        : null}
    </>
  );
}
