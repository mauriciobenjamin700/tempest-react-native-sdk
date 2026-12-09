import { RoundedMagnifierIcon } from '@solar-icons/react-native/bold/rounded-magnifier';
import { Tuning2Icon } from '@solar-icons/react-native/bold/tuning-2';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  type PokemonSortOption,
  QuickFilterModal,
} from '@/features/pokedex/components/QuickFilterModal';
import { usePokemonList } from '@/features/pokedex/hooks/usePokemonList';
import { Button, Input, PokemonCard, ThemedText } from '@/shared/components';
import { useTheme } from '@/shared/hooks';
import type { PokemonTypeName } from '@/shared/types';

import { createStyles } from './styles.module';

export function PokedexHomeScreen() {
  const [search, setSearch] = useState('');
  const [filterVisible, setFilterVisible] = useState(false);
  const [selectedType, setSelectedType] = useState<PokemonTypeName | null>(null);
  const [sortBy, setSortBy] = useState<PokemonSortOption>('id-asc');

  const router = useRouter();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { pokemons, loading, error, refetch } = usePokemonList(50);

  const hasActiveFilters = selectedType !== null || sortBy !== 'id-asc';

  const filteredPokemons = useMemo(() => {
    const query = search.trim().toLowerCase();

    const filtered = pokemons.filter((pokemon) => {
      const matchesQuery =
        !query ||
        pokemon.name.toLowerCase().includes(query) ||
        String(pokemon.id).includes(query);

      const matchesType =
        !selectedType ||
        pokemon.types.some((slot) => slot.type.name === selectedType);

      return matchesQuery && matchesType;
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'id-desc':
          return b.id - a.id;
        case 'name-asc':
          return a.name.localeCompare(b.name);
        case 'name-desc':
          return b.name.localeCompare(a.name);
        case 'id-asc':
        default:
          return a.id - b.id;
      }
    });
  }, [pokemons, search, selectedType, sortBy]);

  function resetFilters() {
    setSelectedType(null);
    setSortBy('id-asc');
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.container}>
        <View style={styles.header}>
          <ThemedText type="title">Pokédex</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Search for any Pokémon by name or using its number in the Pokédex
          </ThemedText>
        </View>

        <View style={styles.searchContainer}>
          <Input
            containerStyle={styles.searchInputWrapper}
            placeholder="Search Pokémon..."
            value={search}
            onChangeText={setSearch}
            leftSlot={
              <RoundedMagnifierIcon size={18} color={theme.colors.textMuted} />
            }
          />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Filter Pokémon"
            onPress={() => {
              Keyboard.dismiss();
              setFilterVisible(true);
            }}
            style={({ pressed }) => [
              styles.filterButton,
              hasActiveFilters && styles.filterButtonActive,
              pressed && styles.filterButtonPressed,
            ]}>
            <Tuning2Icon
              size={20}
              color={hasActiveFilters ? theme.colors.accent : theme.colors.text}
            />
            {hasActiveFilters ? <View style={styles.filterActiveDot} /> : null}
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator size="large" color={theme.colors.accent} />
            <ThemedText type="small" themeColor="textSecondary">
              Carregando Pokémon...
            </ThemedText>
          </View>
        ) : error ? (
          <View style={styles.stateContainer}>
            <ThemedText type="small" themeColor="textSecondary">
              {error}
            </ThemedText>
            <Button label="Tentar novamente" variant="secondary" onPress={refetch} />
          </View>
        ) : (
          <FlatList
            data={filteredPokemons}
            numColumns={2}
            keyExtractor={(item) => String(item.id)}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.listContent}
            columnWrapperStyle={styles.columnWrapper}
            ListEmptyComponent={
              <View style={styles.stateContainer}>
                <ThemedText type="small" themeColor="textSecondary">
                  Nenhum Pokémon encontrado com os filtros atuais.
                </ThemedText>
                {hasActiveFilters ? (
                  <Button
                    label="Limpar filtros"
                    variant="secondary"
                    size="sm"
                    onPress={resetFilters}
                  />
                ) : null}
              </View>
            }
            renderItem={({ item }) => (
              <Pressable
                onPress={() =>
                  router.navigate({
                    pathname: '/details',
                    params: { pokemon: item.name.toLowerCase() },
                  })
                }
                style={({ pressed }) => [
                  styles.cardPressable,
                  pressed && styles.cardPressed,
                ]}>
                <PokemonCard
                  type={item.types[0]?.type.name ?? 'normal'}
                  style={styles.cardContent}>
                  {item.image.front_default ? (
                    <Image
                      source={{ uri: item.image.front_default }}
                      contentFit="contain"
                      style={styles.sprite}
                    />
                  ) : null}
                  <ThemedText type="smallBold" style={styles.pokemonName}>
                    {item.name.charAt(0).toUpperCase() + item.name.slice(1)}
                  </ThemedText>
                  <ThemedText
                    type="caption"
                    themeColor="textSecondary"
                    style={styles.pokemonId}>
                    #{String(item.id).padStart(3, '0')}
                  </ThemedText>
                </PokemonCard>
              </Pressable>
            )}
          />
        )}
      </View>

      <QuickFilterModal
        visible={filterVisible}
        selectedType={selectedType}
        sortBy={sortBy}
        resultCount={filteredPokemons.length}
        onSelectType={setSelectedType}
        onSelectSort={setSortBy}
        onReset={resetFilters}
        onClose={() => setFilterVisible(false)}
      />
    </SafeAreaView>
  );
}
