import { Book2Icon } from '@solar-icons/react-native/bold/book-2';
import { GlobalIcon } from '@solar-icons/react-native/bold/global';
import { HashtagIcon } from '@solar-icons/react-native/bold/hashtag';
import { InfoCircleIcon } from '@solar-icons/react-native/bold/info-circle';
import { MoonIcon } from '@solar-icons/react-native/bold/moon';
import { RefreshIcon } from '@solar-icons/react-native/bold/refresh';
import { Server2Icon } from '@solar-icons/react-native/bold/server-2';
import { SortVerticalIcon } from '@solar-icons/react-native/bold/sort-vertical';
import { StarsMinimalisticIcon } from '@solar-icons/react-native/bold/stars-minimalistic';
import { Sun2Icon } from '@solar-icons/react-native/bold/sun-2';
import Constants from 'expo-constants';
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
              <Sun2Icon
                size={18}
                color={mode === 'light' ? theme.colors.accent : theme.colors.textSecondary}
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
              <MoonIcon
                size={18}
                color={mode === 'dark' ? theme.colors.accent : theme.colors.textSecondary}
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
          IconComponent={HashtagIcon}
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
          IconComponent={StarsMinimalisticIcon}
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
          IconComponent={SortVerticalIcon}
          showChevron
          onPress={() => setSortOrder((prev) => (prev === 'id' ? 'name' : 'id'))}
        />

        <Divider spacing="none" />

        <SettingsRow
          title="Idioma dos tipos"
          value="Português / EN"
          IconComponent={GlobalIcon}
        />

        <Divider spacing="none" />

        <SettingsRow
          title="Cache de consultas"
          subtitle={cacheCleared ? 'Cache local redefinido' : 'Armazenamento temporário de sessão'}
          value={cacheCleared ? 'Limpo' : 'Limpar'}
          IconComponent={RefreshIcon}
          iconTint={cacheCleared ? theme.colors.success : theme.colors.accent}
          onPress={() => setCacheCleared(true)}
        />
      </SettingsSection>

      <SettingsSection title="Sobre">
        <SettingsRow
          title="Versão do app"
          value={`v${appVersion}`}
          IconComponent={InfoCircleIcon}
        />

        <Divider spacing="none" />

        <SettingsRow
          title="Fonte de dados"
          value="pokeapi.co/api/v2"
          IconComponent={Server2Icon}
        />

        <Divider spacing="none" />

        <ExternalLink href="https://pokeapi.co/docs/v2" asChild>
          <SettingsRow
            title="Documentação da PokéAPI"
            subtitle="Referência oficial dos endpoints"
            IconComponent={Book2Icon}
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
