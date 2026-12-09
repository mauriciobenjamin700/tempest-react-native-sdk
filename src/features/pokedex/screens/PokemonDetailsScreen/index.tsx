import { Image } from 'expo-image';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';

import { usePokemon } from '@/features/pokedex/hooks/usePokemon';
import { Card, PokemonCard, ThemedText } from '@/shared/components';
import { useTheme } from '@/shared/hooks';

import { createStyles } from './styles.module';

const DETAIL_TABS = ['Forms', 'Details', 'Moves', 'Stats', 'Weaknesses'] as const;
type DetailTab = (typeof DETAIL_TABS)[number];

export function PokemonDetailsScreen() {
  const params = useLocalSearchParams<{ pokemon?: string }>();
  const navigation = useNavigation();
  const { pokemon, loading, error } = usePokemon(params.pokemon);
  const [activeTab, setActiveTab] = useState<DetailTab>('Forms');
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  useEffect(() => {
    if (!pokemon) return;

    const displayName = pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1);
    navigation.setOptions({
      headerShadowVisible: false,
      headerTitleAlign: 'center',
      headerTintColor: theme.colors.text,
      headerStyle: {
        backgroundColor: theme.colors.background,
      },
      headerTitle: () => (
        <View style={styles.headerTitle}>
          <ThemedText type="smallBold">{displayName}</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            #{String(pokemon.id).padStart(3, '0')}
          </ThemedText>
        </View>
      ),
    });
  }, [pokemon, navigation, styles, theme]);

  if (loading) {
    return (
      <View style={styles.stateContainer}>
        <ActivityIndicator size="large" color={theme.colors.accent} />
      </View>
    );
  }

  if (error || !pokemon) {
    return (
      <View style={styles.stateContainer}>
        <ThemedText type="small" themeColor="textSecondary">
          {error ?? 'Selecione um Pokémon para ver os detalhes.'}
        </ThemedText>
      </View>
    );
  }

  const primaryType = pokemon.types[0]?.type.name ?? 'normal';

  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
      <View style={styles.inner}>
        <PokemonCard style={styles.heroCard} type={primaryType}>
          {pokemon.image.front_default ? (
            <Image
              source={{ uri: pokemon.image.front_default }}
              contentFit="contain"
              style={styles.heroImage}
            />
          ) : null}
          <View style={styles.typesRow}>
            {pokemon.types.map((slot) => (
              <View key={slot.type.name} style={styles.typeLabel}>
                <ThemedText type="caption">{slot.type.name}</ThemedText>
              </View>
            ))}
          </View>
        </PokemonCard>

        <View style={styles.tabRow}>
          {DETAIL_TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[styles.tabButton, isActive && styles.tabButtonActive]}>
                <ThemedText
                  type="caption"
                  themeColor={isActive ? 'accent' : 'textSecondary'}>
                  {tab}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        {activeTab === 'Forms' && (
          <View style={styles.formsRow}>
            <PokemonCard style={styles.formCard} type={primaryType}>
              {pokemon.image.front_default ? (
                <Image
                  source={{ uri: pokemon.image.front_default }}
                  contentFit="contain"
                  style={styles.formImage}
                />
              ) : null}
              <ThemedText type="smallBold">Normal Form</ThemedText>
            </PokemonCard>

            <PokemonCard style={styles.formCard} type={primaryType}>
              {pokemon.image.front_shiny ? (
                <Image
                  source={{ uri: pokemon.image.front_shiny }}
                  contentFit="contain"
                  style={styles.formImage}
                />
              ) : null}
              <ThemedText type="smallBold">Shiny Form</ThemedText>
            </PokemonCard>
          </View>
        )}

        {activeTab === 'Details' && (
          <Card variant="elevated" padding="lg">
            <View style={styles.sectionList}>
              <View style={styles.detailRow}>
                <ThemedText type="small" themeColor="textSecondary">
                  Height
                </ThemedText>
                <ThemedText type="smallBold">{pokemon.height / 10} m</ThemedText>
              </View>
              <View style={styles.detailRow}>
                <ThemedText type="small" themeColor="textSecondary">
                  Weight
                </ThemedText>
                <ThemedText type="smallBold">{pokemon.weight / 10} kg</ThemedText>
              </View>
              <View style={styles.detailRow}>
                <ThemedText type="small" themeColor="textSecondary">
                  Base Experience
                </ThemedText>
                <ThemedText type="smallBold">{pokemon.base_experience}</ThemedText>
              </View>
            </View>
          </Card>
        )}

        {activeTab === 'Moves' && (
          <Card variant="elevated" padding="lg">
            <View style={styles.movesWrap}>
              {pokemon.moves.slice(0, 12).map((entry) => (
                <View key={entry.move.name} style={styles.moveItem}>
                  <ThemedText type="caption">{entry.move.name}</ThemedText>
                </View>
              ))}
            </View>
          </Card>
        )}

        {activeTab === 'Stats' && (
          <Card variant="elevated" padding="lg">
            <View style={styles.sectionList}>
              {pokemon.stats.map((stat) => (
                <View key={stat.stat.name} style={styles.detailRow}>
                  <ThemedText type="small" themeColor="textSecondary">
                    {stat.stat.name}
                  </ThemedText>
                  <ThemedText type="smallBold">{stat.base_stat}</ThemedText>
                </View>
              ))}
            </View>
          </Card>
        )}

        {activeTab === 'Weaknesses' && (
          <Card variant="elevated" padding="lg">
            <ThemedText type="small" themeColor="textSecondary">
              Fraquezas baseadas no tipo principal ({primaryType}) disponíveis na próxima etapa.
            </ThemedText>
          </Card>
        )}
      </View>
    </ScrollView>
  );
}
