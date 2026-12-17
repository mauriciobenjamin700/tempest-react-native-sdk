import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { ThemedText, Toggle, ToggleGroup, ToggleGroupItem } from 'tempest-react-native-sdk/ui';

import { createStyles } from './styles.module';

/** Props of {@link ToggleSection}. */
export type ToggleSectionProps = {
  /** Disables every toggle of the section. */
  disabled: boolean;
};

/**
 * Toggle and ToggleGroup block: the three sizes and two variants of Toggle,
 * a single-selection alignment group and a multiple-selection format group.
 *
 * @param props - {@link ToggleSectionProps}.
 * @returns The section.
 */
export function ToggleSection({ disabled }: ToggleSectionProps) {
  const styles = useStyles(createStyles);
  const [bold, setBold] = useState(false);
  const [align, setAlign] = useState<string | string[]>('left');
  const [formats, setFormats] = useState<string | string[]>(['italic']);

  return (
    <View style={styles.previewStack}>
      <View style={styles.sectionBlock}>
        <ThemedText type="smallBold">Toggle</ThemedText>
        <View style={styles.controlsRow}>
          <Toggle size="sm" pressed={bold} onPressedChange={setBold} disabled={disabled}>
            Negrito
          </Toggle>
          <Toggle defaultPressed disabled={disabled}>
            Médio
          </Toggle>
          <Toggle size="lg" variant="outline" disabled={disabled}>
            Outline
          </Toggle>
        </View>
      </View>
      <View style={styles.sectionBlock}>
        <ThemedText type="smallBold">ToggleGroup</ThemedText>
        <ToggleGroup value={align} onValueChange={setAlign} disabled={disabled}>
          <ToggleGroupItem value="left">Esquerda</ToggleGroupItem>
          <ToggleGroupItem value="center">Centro</ToggleGroupItem>
          <ToggleGroupItem value="right">Direita</ToggleGroupItem>
        </ToggleGroup>
        <ToggleGroup
          type="multiple"
          value={formats}
          onValueChange={setFormats}
          disabled={disabled}>
          <ToggleGroupItem value="bold">B</ToggleGroupItem>
          <ToggleGroupItem value="italic">I</ToggleGroupItem>
          <ToggleGroupItem value="underline">U</ToggleGroupItem>
        </ToggleGroup>
        <ThemedText type="caption" themeColor="textMuted">
          Alinhamento: {String(align) || 'nenhum'} · Formatos:{' '}
          {[formats].flat().join(', ') || 'nenhum'}
        </ThemedText>
      </View>
    </View>
  );
}
