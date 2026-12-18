import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  Badge,
  type BadgeTone,
  Button,
  type ButtonSize,
  type ButtonVariant,
  Divider,
  SegmentedControl,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const BADGE_TONES: { tone: BadgeTone; label: string }[] = [
  { tone: 'neutral', label: 'Neutral' },
  { tone: 'accent', label: 'Accent' },
  { tone: 'success', label: 'Success' },
  { tone: 'warning', label: 'Warning' },
  { tone: 'danger', label: 'Danger' },
];

const ITEM = findShowcaseItem('button-badge')!;

export function ButtonBadgeDemo() {
  const [variant, setVariant] = useState<ButtonVariant>('primary');
  const [size, setSize] = useState<ButtonSize>('md');
  const [disabled, setDisabled] = useState(false);
  const [clicks, setClicks] = useState(0);
  const styles = useStyles(createStyles);

  const controls = (
    <>
      <View style={styles.controlGroup}>
        <ThemedText type="caption" themeColor="textMuted">
          Variante
        </ThemedText>
        <SegmentedControl
          value={variant}
          onChange={setVariant}
          options={[
            { value: 'primary', label: 'Primary' },
            { value: 'secondary', label: 'Secondary' },
            { value: 'ghost', label: 'Ghost' },
          ]}
        />
      </View>

      <View style={styles.controlGroup}>
        <ThemedText type="caption" themeColor="textMuted">
          Tamanho
        </ThemedText>
        <SegmentedControl
          value={size}
          onChange={setSize}
          options={[
            { value: 'sm', label: 'SM' },
            { value: 'md', label: 'MD' },
            { value: 'lg', label: 'LG' },
          ]}
        />
      </View>

      <View style={styles.toggleRow}>
        <ThemedText type="small" themeColor="textSecondary">
          Estado desabilitado: {disabled ? 'Sim' : 'Não'}
        </ThemedText>
        <Button
          size="sm"
          variant="secondary"
          label={disabled ? 'Habilitar' : 'Desabilitar'}
          onPress={() => setDisabled((prev) => !prev)}
        />
      </View>
    </>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stageRow}>
        <Button
          label="Executar ação"
          variant={variant}
          size={size}
          disabled={disabled}
          onPress={() => setClicks((c) => c + 1)}
        />
        <Badge label={`Cliques: ${clicks}`} tone="accent" />
      </View>

      <Divider spacing="sm" />

      <View style={styles.badgeBlock}>
        <ThemedText type="caption" themeColor="textMuted">
          Badge Tones
        </ThemedText>
        <View style={styles.badgeRow}>
          {BADGE_TONES.map((entry) => (
            <Badge key={entry.tone} label={entry.label} tone={entry.tone} />
          ))}
        </View>
      </View>
    </PlaygroundFrame>
  );
}
