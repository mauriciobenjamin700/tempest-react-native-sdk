import { useMemo } from 'react';
import { View } from 'react-native';

import { ScreenLayout } from '@/layouts';
import { Card, ThemedText } from '@/shared/components';
import { useTheme } from '@/shared/hooks';

import { createStyles } from './styles.module';

const REGIONS = [
  { id: 'kanto', name: 'Kanto', range: '#001 – #151', generation: 'Gen I' },
  { id: 'johto', name: 'Johto', range: '#152 – #251', generation: 'Gen II' },
  { id: 'hoenn', name: 'Hoenn', range: '#252 – #386', generation: 'Gen III' },
  { id: 'sinnoh', name: 'Sinnoh', range: '#387 – #493', generation: 'Gen IV' },
  { id: 'unova', name: 'Unova', range: '#494 – #649', generation: 'Gen V' },
  { id: 'kalos', name: 'Kalos', range: '#650 – #721', generation: 'Gen VI' },
];

export function RegionsScreen() {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <ScreenLayout contentContainerStyle={styles.layoutContent}>
      <View style={styles.header}>
        <ThemedText type="title">Regiões</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Catálogo visual de regiões pronto para conectar ao filtro por geração.
        </ThemedText>
      </View>

      <View style={styles.list}>
        {REGIONS.map((region) => (
          <Card key={region.id} variant="elevated" padding="md">
            <View style={styles.row}>
              <View style={styles.info}>
                <ThemedText type="smallBold">{region.name}</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  Pokédex {region.range}
                </ThemedText>
              </View>
              <ThemedText type="smallBold" themeColor="accent">
                {region.generation}
              </ThemedText>
            </View>
          </Card>
        ))}
      </View>
    </ScreenLayout>
  );
}
