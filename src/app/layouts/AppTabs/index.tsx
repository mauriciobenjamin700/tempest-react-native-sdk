import { Image, type ImageSource } from 'expo-image';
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
          <TabTrigger name="home" href="/" asChild>
            <PillTabButton
              label="Home"
              icon={require('@/assets/images/tabIcons/home.png')}
            />
          </TabTrigger>
          <TabTrigger name="explore" href="/explore" asChild>
            <PillTabButton
              label="Explore"
              icon={require('@/assets/images/tabIcons/explore.png')}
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
    icon: ImageSource;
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
      <Image
        source={icon}
        contentFit="contain"
        tintColor={isFocused ? theme.colors.text : theme.colors.textSecondary}
        style={styles.nativeTabIcon}
      />
      <ThemedText
        type={isFocused ? 'smallBold' : 'small'}
        themeColor={isFocused ? 'text' : 'textSecondary'}>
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
