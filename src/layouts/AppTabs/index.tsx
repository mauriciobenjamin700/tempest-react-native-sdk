import { Home2Icon } from '@solar-icons/react-native/bold/home-2';
import { MapIcon } from '@solar-icons/react-native/bold/map';
import { RoundedMagnifierIcon } from '@solar-icons/react-native/linear/rounded-magnifier'
import { SettingsIcon } from '@solar-icons/react-native/bold/settings';
import type { Icon } from '@solar-icons/react-native/lib/types';
import {
  TabList,
  type TabListProps,
  Tabs,
  TabSlot,
  TabTrigger,
  type TabTriggerSlotProps,
} from 'expo-router/ui';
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
            <PillTabButton label="Home" IconComponent={Home2Icon} />
          </TabTrigger>
          <TabTrigger name="search" href="/search" asChild>
            <PillTabButton label="Busca" IconComponent={RoundedMagnifierIcon} />
          </TabTrigger>
          <TabTrigger name="regions" href="/regions" asChild>
            <PillTabButton label="Regiões" IconComponent={MapIcon} />
          </TabTrigger>
          <TabTrigger name="settings" href="/settings" asChild>
            <PillTabButton label="Config" IconComponent={SettingsIcon} />
          </TabTrigger>
        </PillTabBar>
      </TabList>
    </Tabs>
  );
}

type PillTabButtonProps = Omit<TabTriggerSlotProps, 'ref' | 'children'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & {
    label: string;
    IconComponent: Icon;
  };

function PillTabButton({ label, IconComponent, isFocused, ...props }: PillTabButtonProps) {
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
      <IconComponent
        size={21}
        color={isFocused ? theme.colors.text : theme.colors.textSecondary}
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
