import Constants from 'expo-constants';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Pressable, Switch, View } from 'react-native';

import { SettingsRow } from '@/features/settings/components/SettingsRow';
import { SettingsSection } from '@/features/settings/components/SettingsSection';
import { ScreenLayout } from '@/layouts';
import { Divider, ExternalLink, ThemedText } from '@/shared/components';
import { useTheme, useThemeMode } from '@/shared/hooks';

import { createStyles } from './styles.module';

type SortOrder = 'id' | 'name';

export function SettingsScreen() {
  const theme = useTheme();
  const { mode, setMode } = useThemeMode();
  const [showNumbers, setShowNumbers] = useState(true);
  const [highResSprites, setHighResSprites] = useState(true);
  const [sortOrder, setSortOrder] = useState<SortOrder>('id');
  const [cacheCleared, setCacheCleared] = useState(false);

  const styles = useMemo(() => createStyles(theme), [theme]);
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <ScreenLayout contentContainerStyle={styles.layoutContent}>
      <View style={styles.header}>
        <ThemedText type="title">Configurações</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Personalize aparência, exibição da Pokédex e dados do aplicativo.
        </ThemedText>
      </View>

      <SettingsSection title="Aparência">
        <View style={styles.themePickerContainer}>
          <ThemedText type="smallBold">Tema do aplicativo</ThemedText>
          <View style={styles.themeSegmentedTrack}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: mode === 'light' }}
              onPress={() => setMode('light')}
              style={({ pressed }) => [
                styles.themeSegment,
                mode === 'light' && styles.themeSegmentActive,
                pressed && styles.themeSegmentPressed,
              ]}>
              <SymbolView
                name={{ ios: 'sun.max', android: 'light_mode', web: 'light_mode' }}
                size={16}
                tintColor={mode === 'light' ? theme.colors.accent : theme.colors.textSecondary}
              />
              <ThemedText
                type={mode === 'light' ? 'smallBold' : 'small'}
                themeColor={mode === 'light' ? 'text' : 'textSecondary'}>
                Claro
              </ThemedText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: mode === 'dark' }}
              onPress={() => setMode('dark')}
              style={({ pressed }) => [
                styles.themeSegment,
                mode === 'dark' && styles.themeSegmentActive,
                pressed && styles.themeSegmentPressed,
              ]}>
              <SymbolView
                name={{ ios: 'moon', android: 'dark_mode', web: 'dark_mode' }}
                size={16}
                tintColor={mode === 'dark' ? theme.colors.accent : theme.colors.textSecondary}
              />
              <ThemedText
                type={mode === 'dark' ? 'smallBold' : 'small'}
                themeColor={mode === 'dark' ? 'text' : 'textSecondary'}>
                Escuro
              </ThemedText>
            </Pressable>
          </View>
        </View>

        <Divider spacing="none" />

        <SettingsRow
          title="Exibir numeração (#001)"
          subtitle="Mostra o código nacional nos cards"
          icon={{ ios: 'number', android: 'tag', web: 'tag' }}
          rightSlot={
            <Switch
              value={showNumbers}
              onValueChange={setShowNumbers}
              trackColor={{ false: theme.colors.border, true: theme.colors.accent }}
              thumbColor={theme.colors.surface}
            />
          }
        />

        <Divider spacing="none" />

        <SettingsRow
          title="Sprites oficiais"
          subtitle="Prioriza ilustrações nítidas na listagem"
          icon={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
          rightSlot={
            <Switch
              value={highResSprites}
              onValueChange={setHighResSprites}
              trackColor={{ false: theme.colors.border, true: theme.colors.accent }}
              thumbColor={theme.colors.surface}
            />
          }
        />
      </SettingsSection>

      <SettingsSection title="Pokédex & Dados">
        <SettingsRow
          title="Ordenação padrão"
          subtitle="Ordem inicial da grade de Pokémon"
          value={sortOrder === 'id' ? 'Número (#001)' : 'Nome (A–Z)'}
          icon={{ ios: 'arrow.up.arrow.down', android: 'swap_vert', web: 'swap_vert' }}
          showChevron
          onPress={() => setSortOrder((prev) => (prev === 'id' ? 'name' : 'id'))}
        />

        <Divider spacing="none" />

        <SettingsRow
          title="Idioma dos tipos"
          value="Português / EN"
          icon={{ ios: 'globe', android: 'language', web: 'language' }}
        />

        <Divider spacing="none" />

        <SettingsRow
          title="Cache de consultas"
          subtitle={cacheCleared ? 'Cache local redefinido' : 'Armazenamento temporário de sessão'}
          value={cacheCleared ? 'Limpo' : 'Limpar'}
          icon={{ ios: 'arrow.clockwise', android: 'refresh', web: 'refresh' }}
          iconTint={cacheCleared ? theme.colors.success : theme.colors.accent}
          onPress={() => setCacheCleared(true)}
        />
      </SettingsSection>

      <SettingsSection title="Sobre">
        <SettingsRow
          title="Versão do app"
          value={`v${appVersion}`}
          icon={{ ios: 'info.circle', android: 'info', web: 'info' }}
        />

        <Divider spacing="none" />

        <SettingsRow
          title="Fonte de dados"
          value="pokeapi.co/api/v2"
          icon={{ ios: 'server.rack', android: 'dns', web: 'dns' }}
        />

        <Divider spacing="none" />

        <ExternalLink href="https://pokeapi.co/docs/v2" asChild>
          <SettingsRow
            title="Documentação da PokéAPI"
            subtitle="Referência oficial dos endpoints"
            icon={{ ios: 'book', android: 'menu_book', web: 'menu_book' }}
            showChevron
          />
        </ExternalLink>
      </SettingsSection>

      <ThemedText type="caption" themeColor="textMuted" style={styles.footerNote}>
        Tempest Native SDK • Pokédex
      </ThemedText>
    </ScreenLayout>
  );
}
