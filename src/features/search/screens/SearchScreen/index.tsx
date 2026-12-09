import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { ScreenLayout } from '@/layouts';
import { Card, Input, ThemedText } from '@/shared/components';
import { useTheme } from '@/shared/hooks';
import { colorsByType, type PokemonTypeName } from '@/shared/types';

import { createStyles } from './styles.module';

const QUICK_TYPES = Object.keys(colorsByType).slice(0, 8) as PokemonTypeName[];

export function SearchScreen() {
  const [query, setQuery] = useState('');
  const [selectedType, setSelectedType] = useState<PokemonTypeName | null>(null);
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <ScreenLayout contentContainerStyle={styles.layoutContent}>
      <View style={styles.header}>
        <ThemedText type="title">Busca</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Tela preparada para filtros avançados por nome, tipo e geração.
        </ThemedText>
      </View>

      <Input
        value={query}
        onChangeText={setQuery}
        placeholder="Digite o nome ou número..."
        leftSlot={
          <SymbolView
            name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
            size={16}
            tintColor={theme.colors.textMuted}
          />
        }
      />

      <Card variant="elevated" padding="lg">
        <View style={styles.section}>
          <ThemedText type="heading">Tipos populares</ThemedText>
          <View style={styles.typesWrap}>
            {QUICK_TYPES.map((typeName) => {
              const isSelected = selectedType === typeName;
              return (
                <Pressable
                  key={typeName}
                  onPress={() =>
                    setSelectedType((current) => (current === typeName ? null : typeName))
                  }
                  style={[styles.typeOption, isSelected && styles.typeOptionSelected]}>
                  <View
                    style={[
                      styles.typeDot,
                      { backgroundColor: colorsByType[typeName] },
                    ]}
                  />
                  <ThemedText
                    type="small"
                    themeColor={isSelected ? 'accent' : 'text'}>
                    {typeName}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Card>
    </ScreenLayout>
  );
}
