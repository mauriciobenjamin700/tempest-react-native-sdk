import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { Button } from '../Button';
import { createStyles } from './styles.module';

/** Props of {@link PixCopyCode}. */
export type PixCopyCodeProps = {
  /** The copia-e-cola string. */
  code: string;
  /** Button label, idle. */
  copyLabel: string;
  /** Button label for two seconds after a successful copy. */
  copiedLabel: string;
  /** Called after the code reaches the clipboard. */
  onCopied?: () => void;
};

/**
 * Copia-e-cola line plus copy button, the native stand-in for the web SDK
 * `CopyButton`. Uses `expo-clipboard`; on web `setStringAsync` may resolve
 * `false` (async clipboard refused) or reject; either way the copy is
 * treated as not done, the label stays idle and `onCopied` is not called.
 * Every successful copy stores its timestamp, so tapping again restarts the
 * two-second "copied" window from the last tap.
 */
export function PixCopyCode({ code, copyLabel, copiedLabel, onCopied }: PixCopyCodeProps) {
  const styles = useStyles(createStyles);
  const [copiedAt, setCopiedAt] = useState<number | null>(null);
  const copied = copiedAt !== null;

  useEffect(() => {
    if (copiedAt === null) return undefined;
    const timer = setTimeout(() => setCopiedAt(null), 2000);
    return () => clearTimeout(timer);
  }, [copiedAt]);

  const copy = async (): Promise<void> => {
    const ok = await Clipboard.setStringAsync(code).catch(() => false);
    if (!ok) return;
    setCopiedAt(Date.now());
    onCopied?.();
  };

  return (
    <View style={styles.copy}>
      <Text selectable style={styles.code} testID="pix-checkout-code">
        {code}
      </Text>
      <Button
        label={copied ? copiedLabel : copyLabel}
        variant="secondary"
        accessibilityLiveRegion="polite"
        onPress={() => {
          void copy();
        }}
      />
    </View>
  );
}
