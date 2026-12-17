import { type Href, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
import { ListTile } from 'tempest-react-native-sdk/ui';
import {
  Badge,
  Divider,
  EmptyState,
  Input,
  ListSection,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { DemoRenderer } from '../../components/DemoRenderer';
import { ShowcaseSidebar } from '../../components/ShowcaseSidebar';
import {
  filterShowcaseItems,
  groupShowcaseByCategory,
  SHOWCASE_REGISTRY,
} from '../../data/registry';
import type { ShowcaseSlug } from '../../types';
import { createStyles } from './styles.module';

const DESKTOP_BREAKPOINT = 768;

export function ComponentsCatalogScreen() {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const styles = useStyles(createStyles);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSlug, setActiveSlug] = useState<ShowcaseSlug>(
    SHOWCASE_REGISTRY[0].slug
  );

  const isDesktop = width >= DESKTOP_BREAKPOINT;

  if (isDesktop) {
    return (
      <View style={styles.desktopShell} testID="showcase-desktop-layout">
        <ShowcaseSidebar
          activeSlug={activeSlug}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelect={setActiveSlug}
        />

        <ScrollView
          style={styles.desktopMain}
          contentContainerStyle={styles.desktopContent}
          showsVerticalScrollIndicator={false}>
          <DemoRenderer slug={activeSlug} />
        </ScrollView>
      </View>
    );
  }

  const filtered = filterShowcaseItems(searchQuery);
  const groups = groupShowcaseByCategory(filtered);

  return (
    <ScreenLayout edges={['top', 'left', 'right']}>
      <View style={styles.mobileStack} testID="showcase-mobile-layout">
        <View style={styles.mobileHeader}>
          <View style={styles.mobileTitleRow}>
            <ThemedText type="subtitle">Components</ThemedText>
            <Badge label={`${filtered.length}/${SHOWCASE_REGISTRY.length}`} tone="accent" />
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            Explore e teste cada primitiva, overlay e utilitário do Tempest SDK.
          </ThemedText>
        </View>

        <Input
          placeholder="Buscar componente..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          accessibilityLabel="Buscar componente"
        />

        {groups.length === 0 ? (
          <EmptyState
            title="Nenhum componente encontrado"
            description={`Não encontramos resultados para "${searchQuery}".`}
            actionLabel="Limpar busca"
            onAction={() => setSearchQuery('')}
          />
        ) : (
          groups.map((group) => (
            <ListSection key={group.category} title={group.category}>
              {group.items.map((item, index) => (
                <View key={item.slug}>
                  <ListTile
                    title={item.name}
                    subtitle={item.description}
                    showChevron
                    onPress={() => router.push(`/components/${item.slug}` as Href)}
                  />
                  {index < group.items.length - 1 ? <Divider spacing="none" /> : null}
                </View>
              ))}
            </ListSection>
          ))
        )}
      </View>
    </ScreenLayout>
  );
}
