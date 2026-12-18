import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';
import { NativeSheet, type NativeSheetDetent } from 'tempest-react-native-sdk/ios';

import { createStyles } from './styles.module';

const DETENTS: NativeSheetDetent[] = [{ fraction: 0.3 }, 'medium', 'large'];

/**
 * Formats a detent for the demo caption.
 *
 * @param detent - The detent to describe.
 * @returns A short label such as `30%`, `medium` or `200pt`.
 */
function describeDetent(detent: NativeSheetDetent): string {
  if (typeof detent === 'string') {
    return detent;
  }
  return 'fraction' in detent ? `${Math.round(detent.fraction * 100)}%` : `${detent.height}pt`;
}

/**
 * `NativeSheet` demo: a SwiftUI sheet with three detents, controlled so the
 * caption shows where the user left it. Rendered only on iOS.
 */
export function IOSSheetDemo() {
  const styles = useStyles(createStyles);
  const [open, setOpen] = useState(false);
  const [detent, setDetent] = useState<NativeSheetDetent>('medium');

  return (
    <View style={styles.row}>
      <Button size="sm" label="Abrir NativeSheet" onPress={() => setOpen(true)} />
      <ThemedText type="caption" themeColor="textMuted">
        Detent: {describeDetent(detent)}
      </ThemedText>
      <NativeSheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Sheet nativo"
        subtitle="Arraste entre 30%, medium e large"
        detents={DETENTS}
        selectedDetent={detent}
        onDetentChange={setDetent}
        footer={<Button label="Fechar" variant="secondary" onPress={() => setOpen(false)} />}>
        <ThemedText>
          Presentation detents, grabber e swipe para fechar vêm do SwiftUI, com o tema do app.
        </ThemedText>
      </NativeSheet>
    </View>
  );
}
