import { setStringAsync } from 'expo-clipboard';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  type GestureResponderEvent,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';
import { COPY_BUTTON_MESSAGES } from '../../../../services/i18n/messages/copyButton';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { createStyles } from './styles.module';

/**
 * Props of {@link CopyButton}. Same as the web SDK (`value`, `timeout`,
 * `children`, `locale`, `onCopied`).
 *
 * Platform divergences: `onClick` is `onPress` and the button HTML attributes
 * are `PressableProps`; `className` becomes `style`. Without a `locale`
 * prop the label follows the `I18nProvider` (catalog keys
 * `tempest.copyButton.copy` / `.copied`), else pt-BR; the web SDK still
 * defaults to English with no provider.
 */
export type CopyButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  /** Text written to the clipboard when the button is pressed. */
  value: string;
  /** How long (ms) the "copied" state stays active before resetting. Defaults to 2000. */
  timeout?: number;
  /** Optional label, rendered in both states. Falls back to the `locale`'s "Copy" / "Copied". */
  children?: ReactNode;
  /**
   * Language of the default label. Default: the `I18nProvider` locale, else
   * `'pt-BR'`. Ignored when `children` are given.
   */
  locale?: TempestLocale;
  /** Called after a successful clipboard write. */
  onCopied?: () => void;
  style?: StyleProp<ViewStyle>;
};

/**
 * Button that copies a string to the clipboard (`expo-clipboard`) and shows a
 * transient "copied" state for `timeout` milliseconds.
 *
 * A failed write (on web, `setStringAsync` resolves `false` or rejects outside
 * a secure context or without permission) is swallowed: the button simply
 * never enters the "copied" state, which is the feedback the user needs. The
 * reset timer is cleared on unmount, and a write that settles after unmount
 * still fires `onCopied` (the text did reach the clipboard) but neither
 * touches state nor schedules a new timer.
 *
 * @example
 * <CopyButton value="npm i tempest-react-native-sdk" />
 * <CopyButton value={token} locale="pt-BR" onCopied={() => haptics()} />
 */
export function CopyButton({
  value,
  timeout = 2000,
  children,
  locale,
  onCopied,
  onPress,
  disabled,
  style,
  ...rest
}: CopyButtonProps) {
  const styles = useStyles(createStyles);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);
  const text = useTempestText(COPY_BUTTON_MESSAGES, locale);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (timer.current !== null) clearTimeout(timer.current);
    };
  }, []);

  async function handlePress(event: GestureResponderEvent): Promise<void> {
    onPress?.(event);
    try {
      const saved = await setStringAsync(value);
      if (saved === false) return;
      onCopied?.();
      if (!mounted.current) return;
      setCopied(true);
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), timeout);
    } catch {
      return;
    }
  }

  const labelStyle = [styles.label, copied && styles.labelCopied];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      accessibilityLiveRegion="polite"
      disabled={disabled}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.button,
        pressed && styles.pressed,
        copied && styles.copied,
        disabled && styles.disabled,
        style,
      ]}
      {...rest}>
      {renderTextChildren(children ?? text.t(copied ? 'tempest.copyButton.copied' : 'tempest.copyButton.copy'), labelStyle)}
    </Pressable>
  );
}
