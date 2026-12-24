import type { Href } from 'expo-router';
import { renderRouter, screen, within } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import * as ReactNative from 'react-native';
import { Text } from 'react-native';

import { TempestProvider } from '../../../core/providers/TempestProvider';
import { createMemoryStorage } from '../../../storage/memoryStorage';

import { AppTabs as NativeAppTabs, type AppTabItem } from '../index';
import { AppTabs as WebAppTabs } from '../index.web';

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaProvider: ({ children }: { children: ReactNode }) => children,
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

const TABS: AppTabItem[] = [
  {
    name: 'index',
    href: '/' as Href,
    label: 'Overview',
    renderIcon: () => null,
  },
  {
    name: 'settings',
    href: '/settings' as Href,
    label: 'Settings',
    renderIcon: () => null,
  },
];

function mockWindowWidth(width: number) {
  jest.spyOn(ReactNative.Dimensions, 'get').mockReturnValue({
    width,
    height: 844,
    scale: 2,
    fontScale: 1,
  });
}

function renderTabs(layout: () => ReactNode) {
  return renderRouter({
    _layout: () => (
      <TempestProvider storage={createMemoryStorage()} initialThemePreference="light">
        {layout()}
      </TempestProvider>
    ),
    index: () => <Text>Home screen</Text>,
    settings: () => <Text>Settings screen</Text>,
  });
}

describe('AppTabs', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('native', () => {
    it('renders the tab triggers and ignores the web-only header props', async () => {
      await renderTabs(() => (
        <NativeAppTabs
          tabs={TABS}
          brandName="Brand Web"
          webHeaderRight={<Text>Web toggle</Text>}
        />
      ));

      expect(screen.getByText('Home screen')).toBeTruthy();
      expect(screen.getAllByRole('tab')).toHaveLength(2);
      expect(screen.queryByText('Brand Web')).toBeNull();
      expect(screen.queryByText('Web toggle')).toBeNull();
    });
  });

  describe('web header', () => {
    it('shows the brand on wide viewports', async () => {
      mockWindowWidth(1280);
      await renderTabs(() => (
        <WebAppTabs tabs={TABS} brandName="Brand Web" webHeaderRight={<Text>Web toggle</Text>} />
      ));

      expect(screen.getByText('Brand Web')).toBeTruthy();
      expect(screen.getByText('Web toggle')).toBeTruthy();
      expect(screen.getAllByRole('tab')).toHaveLength(2);
    });

    it('shows no demo brand without brandName', async () => {
      mockWindowWidth(1280);
      await renderTabs(() => <WebAppTabs tabs={TABS} />);

      expect(screen.getAllByRole('tab')).toHaveLength(2);
      expect(screen.queryByText('Tempest SDK')).toBeNull();
    });

    it('hides the brand and lets the tabs scroll horizontally on narrow viewports', async () => {
      mockWindowWidth(390);
      await renderTabs(() => (
        <WebAppTabs tabs={TABS} brandName="Brand Web" webHeaderRight={<Text>Web toggle</Text>} />
      ));

      expect(screen.queryByText('Brand Web')).toBeNull();
      expect(screen.getByText('Web toggle')).toBeTruthy();

      const tabsScroll = screen.getByTestId('app-tabs-web-scroll');
      expect(tabsScroll.props.horizontal).toBe(true);
      expect(within(tabsScroll).getAllByRole('tab')).toHaveLength(2);
    });
  });
});
