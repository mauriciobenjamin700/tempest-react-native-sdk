import { useEffect } from 'react';
import { AccessibilityInfo, Animated, Platform, Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { OverlayCloseButton } from '../internal/OverlayCloseButton';
import { useEnterTransition } from '../internal/useEnterTransition';
import type { ToastEntry } from './context';
import { createStyles, toastToneColor } from './styles.module';

/** Distance a toast travels while it fades in, in px. */
const ENTER_DISTANCE = 12;

type ToastItemProps = {
  toast: ToastEntry;
  /** Whether to draw the variant's 4px left accent, already resolved against the provider. */
  showAccentBorder: boolean;
  onDismiss: (id: string) => void;
  /** Whether the stack sits at the top, so the toast drops in from above. */
  fromTop: boolean;
};

/**
 * One toast: optional leading icon, title, description and close button.
 * The left border carries the variant color at 4px unless `showAccentBorder`
 * is off, then it is a plain 1px `colors.border` like the other sides.
 *
 * Auto-dismisses after `duration` ms (`0` keeps it); showing it again with
 * the same `id` restarts the countdown with the new content. It fades and slides in
 * unless the OS asks for reduced motion. Announcement: Android and web read
 * it through the stack's polite live region; iOS has no live regions, so the
 * text is announced once with `AccessibilityInfo.announceForAccessibility`.
 */
export function ToastItem({ toast, showAccentBorder, onDismiss, fromTop }: ToastItemProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const { progress } = useEnterTransition(true);
  const { id, duration, revision, title, description } = toast;

  useEffect(() => {
    if (!duration) {
      return;
    }
    const timer = setTimeout(() => onDismiss(id), duration);
    return () => clearTimeout(timer);
  }, [id, duration, revision, onDismiss]);

  useEffect(() => {
    const message = [title, description].filter(Boolean).join('. ');
    if (Platform.OS === 'ios' && message) {
      AccessibilityInfo.announceForAccessibility(message);
    }
  }, [title, description, revision]);

  const icon = renderTextChildren(toast.icon);
  const centered = toast.align === 'center';
  const iconA11y = toast.iconLabel
    ? { role: 'img' as const, accessible: true, accessibilityLabel: toast.iconLabel }
    : { 'aria-hidden': true };

  return (
    <Animated.View
      testID={`toast-${id}`}
      style={[
        styles.toast,
        icon !== null && styles.withIcon,
        showAccentBorder
          ? { borderLeftColor: toastToneColor(theme, toast.variant) }
          : styles.withoutAccent,
        {
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [fromTop ? -ENTER_DISTANCE : ENTER_DISTANCE, 0],
              }),
            },
          ],
        },
      ]}>
      {icon !== null ? (
        <View style={styles.leading} {...iconA11y}>
          {icon}
        </View>
      ) : null}
      <View style={[styles.content, centered && styles.contentCenter]}>
        {title ? <Text style={[styles.title, centered && styles.textCenter]}>{title}</Text> : null}
        {description ? (
          <Text style={[styles.description, centered && styles.textCenter]}>{description}</Text>
        ) : null}
      </View>
      <OverlayCloseButton label="Fechar notificação" size={14} onPress={() => onDismiss(id)} />
    </Animated.View>
  );
}
