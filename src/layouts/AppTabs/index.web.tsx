import {
  TabList,
  type TabListProps,
  Tabs,
  TabSlot,
  TabTrigger,
  type TabTriggerSlotProps,
} from 'expo-router/ui';
import { SymbolView } from 'expo-symbols';
import { type ComponentProps, useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { APP_NAME } from '@/core/constants/app';
import { ExternalLink } from '@/shared/components/ExternalLink';
import { ThemedText } from '@/shared/components/ThemedText';
import { ThemedView } from '@/shared/components/ThemedView';
import { useTheme } from '@/shared/hooks';

import { createStyles } from './styles.module';

export function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="index" href="/" asChild>
            <TabButton>Home</TabButton>
          </TabTrigger>
          <TabTrigger name="search" href="/search" asChild>
            <TabButton>Busca</TabButton>
          </TabTrigger>
          <TabTrigger name="regions" href="/regions" asChild>
            <TabButton>Regiões</TabButton>
          </TabTrigger>
          <TabTrigger name="settings" href="/settings" asChild>
            <TabButton>Config</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'>;

function TabButton({ children, isFocused, ...props }: TabButtonProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <Pressable {...props} style={({ pressed }) => pressed && styles.pressed}>
      <ThemedView
        type={isFocused ? 'surface' : 'surfaceSubtle'}
        style={[styles.webTabButtonView, isFocused && styles.webTabButtonActive]}>
        <ThemedText type="small" themeColor={isFocused ? 'text' : 'textSecondary'}>
          {children}
        </ThemedText>
      </ThemedView>
    </Pressable>
  );
}

function CustomTabList(props: TabListProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View {...props} style={styles.webListContainer}>
      <ThemedView type="surfaceSubtle" style={styles.webInnerContainer}>
        <ThemedText type="smallBold" style={styles.brandText}>
          {APP_NAME}
        </ThemedText>

        {props.children}

        <ExternalLink href="https://pokeapi.co/docs/v2" asChild>
          <Pressable style={styles.externalPressable}>
            <ThemedText type="link">PokéAPI</ThemedText>
            <SymbolView
              tintColor={theme.colors.text}
              name={{ ios: 'arrow.up.right.square', web: 'link' }}
              size={12}
            />
          </Pressable>
        </ExternalLink>
      </ThemedView>
    </View>
  );
}
