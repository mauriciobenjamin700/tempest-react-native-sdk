import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { useStyles } from '@/shared/hooks';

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
 */
export function PixCopyCode({ code, copyLabel, copiedLabel, onCopied }: PixCopyCodeProps) {
  const styles = useStyles(createStyles);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async (): Promise<void> => {
    const ok = await Clipboard.setStringAsync(code).catch(() => false);
    if (!ok) return;
    setCopied(true);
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
