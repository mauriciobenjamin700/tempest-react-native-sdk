import { SymbolView } from 'expo-symbols';
import { useMemo } from 'react';
import { View } from 'react-native';

import type { FeatureSlotItem } from '@/features/home/types';
import { Badge, Card, ThemedText } from '@/shared/components';
import { useTheme } from '@/shared/hooks';

import { createStyles } from './styles.module';

export type FeaturePreviewCardProps = {
  item: FeatureSlotItem;
};

export function FeaturePreviewCard({ item }: FeaturePreviewCardProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <Card variant="elevated" padding="md">
      <View style={styles.row}>
        <View style={styles.iconChip}>
          <SymbolView
            name={item.icon as Parameters<typeof SymbolView>[0]['name']}
            size={20}
            tintColor={theme.colors.accent}
          />
        </View>

        <View style={styles.content}>
          <ThemedText type="smallBold">{item.title}</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {item.subtitle}
          </ThemedText>
        </View>

        <Badge label={item.badgeLabel} tone={item.badgeTone} />
      </View>
    </Card>
  );
}
