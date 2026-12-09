import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePokemonList } from '@/features/pokedex/hooks/usePokemonList';
import { Button, Input, PokemonCard, ThemedText } from '@/shared/components';
import { useTheme } from '@/shared/hooks';

import { createStyles } from './styles.module';

export function PokedexHomeScreen() {
  const [search, setSearch] = useState('');
  const router = useRouter();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { pokemons, loading, error, refetch } = usePokemonList(50);

  const filteredPokemons = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return pokemons;
    return pokemons.filter(
      (pokemon) =>
        pokemon.name.toLowerCase().includes(query) ||
        String(pokemon.id).includes(query)
    );
  }, [pokemons, search]);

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
              <SymbolView
                name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
                size={16}
                tintColor={theme.colors.textMuted}
              />
            }
          />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Filter Pokémon"
            onPress={() => {
              Keyboard.dismiss();
              router.navigate('/search');
            }}
            style={({ pressed }) => [
              styles.filterButton,
              pressed && styles.filterButtonPressed,
            ]}>
            <SymbolView
              name={{ ios: 'slider.horizontal.3', android: 'tune', web: 'tune' }}
              size={20}
              tintColor={theme.colors.text}
            />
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
                  Nenhum Pokémon encontrado para "{search}".
                </ThemedText>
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
    </SafeAreaView>
  );
}
