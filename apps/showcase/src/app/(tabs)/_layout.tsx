import { Home2Icon } from '@solar-icons/react-native/bold/home-2';
import { LayersIcon } from '@solar-icons/react-native/bold/layers';
import { MoonIcon } from '@solar-icons/react-native/bold/moon';
import { SettingsIcon } from '@solar-icons/react-native/bold/settings';
import { Sun2Icon } from '@solar-icons/react-native/bold/sun-2';
import { Widget2Icon } from '@solar-icons/react-native/bold/widget-2';
import type { Href } from 'expo-router';

import { useTheme, useThemeMode } from 'tempest-react-native-sdk';
import { AppTabs, type AppTabItem } from 'tempest-react-native-sdk/layouts';
import { Button } from 'tempest-react-native-sdk/ui';

const TABS: AppTabItem[] = [
  {
    name: 'index',
    href: '/(tabs)' as Href,
    label: 'Overview',
    renderIcon: ({ color, size }) => <Home2Icon size={size} color={color} />,
  },
  {
    name: 'components',
    href: '/(tabs)/components' as Href,
    label: 'Components',
    renderIcon: ({ color, size }) => <Widget2Icon size={size} color={color} />,
  },
  {
    name: 'flows',
    href: '/(tabs)/flows' as Href,
    label: 'Flows',
    renderIcon: ({ color, size }) => <LayersIcon size={size} color={color} />,
  },
  {
    name: 'settings',
    href: '/(tabs)/settings' as Href,
    label: 'Settings',
    renderIcon: ({ color, size }) => <SettingsIcon size={size} color={color} />,
  },
];

export default function TabsLayout() {
  const theme = useTheme();
  const { mode, toggleMode } = useThemeMode();
  const isDark = mode === 'dark';

  return (
    <AppTabs
      tabs={TABS}
      brandName="Tempest SDK"
      webHeaderRight={
        <Button
          size="sm"
          variant="secondary"
          label={isDark ? 'Light' : 'Dark'}
          accessibilityLabel={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          leftIcon={
            isDark ? (
              <Sun2Icon size={16} color={theme.colors.text} />
            ) : (
              <MoonIcon size={16} color={theme.colors.text} />
            )
          }
          onPress={toggleMode}
        />
      }
    />
  );
}
