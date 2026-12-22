import { Pressable, ScrollView, View } from 'react-native';

import { useStyles, useThemeMode } from 'tempest-react-native-sdk';
import { Badge, Button, Input, ThemedText } from 'tempest-react-native-sdk/ui';

import {
  filterShowcaseItems,
  groupShowcaseByCategory,
  SHOWCASE_REGISTRY,
} from '../../data/registry';
import type { ShowcaseSlug } from '../../types';
import { createStyles } from './styles.module';

export type ShowcaseSidebarProps = {
  activeSlug: ShowcaseSlug;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSelect: (slug: ShowcaseSlug) => void;
};

export function ShowcaseSidebar({
  activeSlug,
  searchQuery,
  onSearchChange,
  onSelect,
}: ShowcaseSidebarProps) {
  const styles = useStyles(createStyles);
  const { mode, toggleMode } = useThemeMode();
  const filtered = filterShowcaseItems(searchQuery);
  const groups = groupShowcaseByCategory(filtered);

  return (
    <View style={styles.sidebar} testID="showcase-sidebar">
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <ThemedText type="heading">Components</ThemedText>
          <Badge label={`${SHOWCASE_REGISTRY.length}`} variant="primary" />
        </View>
        <Input
          placeholder="Buscar componente..."
          value={searchQuery}
          onChangeText={onSearchChange}
          accessibilityLabel="Buscar componente no menu lateral"
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {groups.length === 0 ? (
          <ThemedText type="caption" themeColor="textMuted" style={styles.emptyText}>
            {`Nenhum componente encontrado para "${searchQuery}".`}
          </ThemedText>
        ) : (
          groups.map((group) => (
            <View key={group.category} style={styles.group}>
              <ThemedText
                type="caption"
                themeColor="textMuted"
                style={styles.groupTitle}>
                {group.category}
              </ThemedText>

              {group.items.map((item) => {
                const isActive = item.slug === activeSlug;
                return (
                  <Pressable
                    key={item.slug}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isActive }}
                    onPress={() => onSelect(item.slug)}
                    style={({ pressed }) => [
                      styles.navItem,
                      isActive && styles.navItemActive,
                      pressed && !isActive && styles.navItemPressed,
                    ]}>
                    <View
                      style={isActive ? styles.activeDot : styles.inactiveDot}
                    />
                    <ThemedText
                      type="small"
                      numberOfLines={1}
                      style={[
                        styles.navLabel,
                        isActive && styles.navLabelActive,
                      ]}>
                      {item.name}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          ))
        )}
      </ScrollView>

      <View style={styles.footer}>
        <ThemedText type="caption" themeColor="textSecondary">
          Tema: {mode === 'dark' ? 'Escuro' : 'Claro'}
        </ThemedText>
        <Button
          size="sm"
          variant="secondary"
          label={mode === 'dark' ? 'Claro' : 'Escuro'}
          onPress={toggleMode}
        />
      </View>
    </View>
  );
}
