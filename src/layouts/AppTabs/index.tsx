import {
  TabList,
  type TabListProps,
  Tabs,
  TabSlot,
  TabTrigger,
  type TabTriggerSlotProps,
} from 'expo-router/ui';
import { type SFSymbol, SymbolView } from 'expo-symbols';
import { type ComponentProps, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/shared/components/ThemedText';
import { useTheme } from '@/shared/hooks';

import { createStyles } from './styles.module';

export function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />
      <TabList asChild>
        <PillTabBar>
          <TabTrigger name="index" href="/" asChild>
            <PillTabButton
              label="Home"
              icon={{ ios: 'house', android: 'home', web: 'home' }}
            />
          </TabTrigger>
          <TabTrigger name="search" href="/search" asChild>
            <PillTabButton
              label="Busca"
              icon={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
            />
          </TabTrigger>
          <TabTrigger name="regions" href="/regions" asChild>
            <PillTabButton
              label="Regiões"
              icon={{ ios: 'map', android: 'map', web: 'map' }}
            />
          </TabTrigger>
          <TabTrigger name="settings" href="/settings" asChild>
            <PillTabButton
              label="Config"
              icon={{ ios: 'gearshape', android: 'settings', web: 'settings' }}
            />
          </TabTrigger>
        </PillTabBar>
      </TabList>
    </Tabs>
  );
}

type PillTabButtonProps = Omit<TabTriggerSlotProps, 'ref' | 'children'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & {
    label: string;
    icon: {
      ios: SFSymbol;
      android: string;
      web: string;
    };
  };

function PillTabButton({ label, icon, isFocused, ...props }: PillTabButtonProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: Boolean(isFocused) }}
      style={({ pressed }) => [
        styles.nativeTabItem,
        isFocused && styles.nativeTabItemActive,
        pressed && styles.pressed,
      ]}>
      <SymbolView
        name={icon as Parameters<typeof SymbolView>[0]['name']}
        size={19}
        tintColor={isFocused ? theme.colors.text : theme.colors.textSecondary}
      />
      <ThemedText
        type="caption"
        numberOfLines={1}
        themeColor={isFocused ? 'text' : 'textSecondary'}
        style={styles.nativeTabLabel}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

function PillTabBar({ children, ...props }: TabListProps) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View
      {...props}
      pointerEvents="box-none"
      style={[
        styles.nativeBarWrapper,
        { paddingBottom: Math.max(insets.bottom, theme.spacing.md) },
      ]}>
      <View style={styles.nativePillBar}>{children}</View>
    </View>
  );
}
