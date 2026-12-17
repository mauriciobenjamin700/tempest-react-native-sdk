import { useState } from 'react';
import { View } from 'react-native';

import { useStyles, useTheme } from 'tempest-react-native-sdk';
import { fromMaterialSymbol } from 'tempest-react-native-sdk/icons';
import { Badge, Button, Icon, IconPicker, ThemedText } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('icons')!;

const SAMPLE_SLUGS = ['house', 'search', 'bell', 'heart', 'settings', 'user', 'camera', 'trash'];

const MATERIAL_CODES = ['build', 'format_paint', 'electrical_services'];

export function IconsDemo() {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const [slug, setSlug] = useState('house');
  const [size, setSize] = useState(24);

  const controls = (
    <View style={styles.row}>
      <Button size="sm" variant="secondary" label="Menor" onPress={() => setSize((s) => Math.max(16, s - 4))} />
      <Button size="sm" variant="secondary" label="Maior" onPress={() => setSize((s) => Math.min(48, s + 4))} />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <View style={styles.row}>
          {SAMPLE_SLUGS.map((name) => (
            <Icon key={name} name={name} size={size} accessibilityLabel={name} />
          ))}
          <Icon name="heart" size={size} color={theme.colors.danger} />
        </View>
        <View style={styles.row}>
          {MATERIAL_CODES.map((code) => (
            <View key={code} style={styles.material}>
              <Icon name={fromMaterialSymbol(code)} size={20} />
              <Badge label={`${code} → ${fromMaterialSymbol(code)}`} />
            </View>
          ))}
        </View>
        <IconPicker label="Ícone" value={slug} onChange={setSlug} limit={12} />
        <ThemedText type="caption">{`value: ${slug || '—'}`}</ThemedText>
      </View>
    </PlaygroundFrame>
  );
}
