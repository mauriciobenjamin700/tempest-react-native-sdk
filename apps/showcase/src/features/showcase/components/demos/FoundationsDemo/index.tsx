import { useState } from 'react';
import { View } from 'react-native';

import {
  useStyles,
  useTheme,
  Radius,
  Spacing,
  ThemeScope,
  type ThemeColor,
} from 'tempest-react-native-sdk';
import { SegmentedControl, ThemedText, type ThemedTextType } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { ScopedCard } from './ScopedCard';
import { createStyles } from './styles.module';

type FoundationTab = 'all' | 'colors' | 'layout' | 'type';

const COLOR_KEYS: ThemeColor[] = [
  'background',
  'surface',
  'surfaceSubtle',
  'border',
  'text',
  'accent',
  'success',
  'warning',
  'danger',
];

const TYPE_SAMPLES: { type: ThemedTextType; label: string }[] = [
  { type: 'title', label: 'Title 32' },
  { type: 'subtitle', label: 'Subtitle 24' },
  { type: 'heading', label: 'Heading 18' },
  { type: 'default', label: 'Default 16' },
  { type: 'smallBold', label: 'Small Bold 14' },
  { type: 'caption', label: 'Caption 12' },
];

const ITEM = findShowcaseItem('foundations')!;

export function FoundationsDemo() {
  const [tab, setTab] = useState<FoundationTab>('all');
  const theme = useTheme();
  const styles = useStyles(createStyles);

  const showColors = tab === 'all' || tab === 'colors';
  const showLayout = tab === 'all' || tab === 'layout';
  const showType = tab === 'all' || tab === 'type';

  return (
    <PlaygroundFrame
      item={ITEM}
      controls={
        <SegmentedControl
          value={tab}
          onChange={setTab}
          options={[
            { value: 'all', label: 'Todos' },
            { value: 'colors', label: 'Cores' },
            { value: 'layout', label: 'Escala' },
            { value: 'type', label: 'Tipo' },
          ]}
        />
      }>
      {showColors ? (
        <View style={styles.section}>
          <ThemedText type="caption" themeColor="textMuted" style={styles.sectionHeading}>
            Palette ({theme.mode})
          </ThemedText>
          <View style={styles.swatchGrid}>
            {COLOR_KEYS.map((key) => (
              <View key={key} style={styles.swatchCard}>
                <View style={[styles.swatchColor, { backgroundColor: theme.colors[key] }]} />
                <View style={styles.swatchMeta}>
                  <ThemedText type="caption" numberOfLines={1}>
                    {key}
                  </ThemedText>
                  <ThemedText type="caption" themeColor="textMuted">
                    {theme.colors[key]}
                  </ThemedText>
                </View>
              </View>
            ))}
          </View>
          <ThemedText type="caption" themeColor="textMuted" style={styles.sectionHeading}>
            ThemeScope
          </ThemedText>
          <ThemeScope mode={theme.mode === 'dark' ? 'light' : 'dark'}>
            <ScopedCard />
          </ThemeScope>
        </View>
      ) : null}

      {showLayout ? (
        <View style={styles.section}>
          <ThemedText type="caption" themeColor="textMuted" style={styles.sectionHeading}>
            Spacing & Radius
          </ThemedText>
          <View style={styles.spacingList}>
            {(Object.entries(Spacing) as [string, number][]).map(([key, px]) => (
              <View key={key} style={styles.spacingRow}>
                <ThemedText type="caption" themeColor="textSecondary" style={styles.spacingLabel}>
                  {key} ({px}px)
                </ThemedText>
                <View style={[styles.spacingBar, { width: Math.min(px * 4, 220) }]} />
              </View>
            ))}
          </View>
          <View style={styles.radiusGrid}>
            {(Object.entries(Radius) as [string, number][]).map(([key, value]) => (
              <View
                key={key}
                style={[styles.radiusBox, { borderRadius: Math.min(value, 26) }]}>
                <ThemedText type="caption" themeColor="accent">
                  {key}
                </ThemedText>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {showType ? (
        <View style={styles.section}>
          <ThemedText type="caption" themeColor="textMuted" style={styles.sectionHeading}>
            Typography Scale
          </ThemedText>
          <View style={styles.typeList}>
            {TYPE_SAMPLES.map((sample) => (
              <View key={sample.type} style={styles.typeRow}>
                <ThemedText type={sample.type}>{sample.label}</ThemedText>
                <ThemedText type="caption" themeColor="textMuted">
                  {sample.type}
                </ThemedText>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </PlaygroundFrame>
  );
}
