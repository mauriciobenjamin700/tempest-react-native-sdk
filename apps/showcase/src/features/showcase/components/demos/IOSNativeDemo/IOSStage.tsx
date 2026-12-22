import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { Badge, ThemedText } from 'tempest-react-native-sdk/ui';
import {
  ContextMenu,
  DatePicker,
  GlassSurface,
  HAPTIC_PRESETS,
  type HapticPreset,
  Select,
  SFSymbol,
  Switch,
  triggerHaptic,
} from 'tempest-react-native-sdk/ios';

import { IOSSheetDemo } from './IOSSheetDemo';
import { createStyles } from './styles.module';

const PRESETS = Object.keys(HAPTIC_PRESETS) as HapticPreset[];

/**
 * The iOS-only part of the demo. Rendered only when `Platform.OS === 'ios'`,
 * since every component here throws on other platforms in development.
 */
export function IOSStage() {
  const styles = useStyles(createStyles);
  const [date, setDate] = useState('2026-12-14');
  const [city, setCity] = useState<string | number>('');
  const [preset, setPreset] = useState<string | number>('selection');
  const [lastAction, setLastAction] = useState('nenhuma');

  return (
    <View style={styles.stage}>
      <GlassSurface tint="accentTint" interactive>
        <View style={styles.row}>
          <SFSymbol name="sparkles" color="accent" accessibilityLabel="Destaque" />
          <ThemedText type="small">Liquid Glass (iOS 26) com fallback opaco</ThemedText>
        </View>
      </GlassSurface>

      <DatePicker label="Data" value={date} onChange={setDate} helperText={`value: "${date}"`} />

      <Select
        label="Cidade"
        placeholder="Escolha uma cidade"
        value={city}
        onChange={setCity}
        options={[
          { value: 'sp', label: 'São Paulo' },
          { value: 'rj', label: 'Rio de Janeiro' },
          { value: 'bh', label: 'Belo Horizonte' },
        ]}
      />

      <Switch label="Notificações" defaultChecked onChange={() => triggerHaptic('light')} />

      <Select
        label="Haptic preset"
        presentation="wheel"
        value={preset}
        onChange={(next) => {
          setPreset(next);
          triggerHaptic(next as HapticPreset);
        }}
        options={PRESETS.map((name) => ({ value: name, label: name }))}
        helperText={HAPTIC_PRESETS[preset as HapticPreset]}
      />

      <IOSSheetDemo />

      <View style={styles.row}>
        <ContextMenu
          items={[
            { label: 'Copiar', systemImage: 'doc.on.doc', onSelect: () => setLastAction('copiar') },
            { separator: true },
            {
              label: 'Apagar',
              systemImage: 'trash',
              danger: true,
              onSelect: () => {
                setLastAction('apagar');
                triggerHaptic('warning');
              },
            },
          ]}>
          <Badge label="Pressione e segure" variant="primary" />
        </ContextMenu>
        <ThemedText type="caption" themeColor="textMuted">
          Última ação: {lastAction}
        </ThemedText>
      </View>
    </View>
  );
}
