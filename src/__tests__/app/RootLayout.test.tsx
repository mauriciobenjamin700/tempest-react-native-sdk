import { act, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import RootLayout from '@/app/_layout';

const mockPreferences = {
  isHydrated: true,
  hasCompletedOnboarding: false,
};

const mockReplace = jest.fn();

jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
  hide: jest.fn(),
}));

const splash = jest.requireMock<{
  preventAutoHideAsync: jest.Mock;
  hide: jest.Mock;
}>('expo-splash-screen');
const mockHide = splash.hide;
const mockPreventAutoHide = splash.preventAutoHideAsync;

jest.mock('@/layouts', () => {
  const { Text: MockText } = jest.requireActual<typeof import('react-native')>(
    'react-native'
  );
  return { BootScreen: () => <MockText>boot-screen</MockText> };
});

jest.mock('expo-router', () => ({
  ...jest.requireActual<typeof import('expo-router')>('expo-router'),
  useRouter: () => ({
    ...jest.requireActual<typeof import('expo-router')>('expo-router').router,
    replace: mockReplace,
  }),
}));

jest.mock('@/core/providers/AppProviders', () => ({
  AppProviders: ({ children }: { children: unknown }) => children,
}));

jest.mock('@/shared/hooks', () => ({
  useTheme: () => ({ colors: { background: '#fff', text: '#000' } }),
}));

jest.mock('@/store', () => ({
  useUserPreferences: () => mockPreferences,
}));

function HomeRoute() {
  return <Text>home</Text>;
}

function OnboardingRoute() {
  return <Text>onboarding</Text>;
}

function TabsLayout() {
  const { Slot } = jest.requireActual<typeof import('expo-router')>(
    'expo-router'
  );
  return <Slot />;
}

const routes = {
  _layout: RootLayout,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': HomeRoute,
  onboarding: OnboardingRoute,
  'components/[slug]': () => <Text>component</Text>,
};

describe('RootLayout onboarding guard', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockHide.mockClear();
    mockPreferences.isHydrated = true;
    mockPreferences.hasCompletedOnboarding = false;
  });

  test('redirects to onboarding through Stack.Protected only', async () => {
    const result = await renderRouter(routes, { initialUrl: '/' });

    expect(await screen.findByText('onboarding')).toBeTruthy();
    expect(result.getPathname()).toBe('/onboarding');
    expect(mockReplace).not.toHaveBeenCalled();
  });

  test('renders the tabs when onboarding is completed', async () => {
    mockPreferences.hasCompletedOnboarding = true;

    const result = await renderRouter(routes, { initialUrl: '/' });

    expect(await screen.findByText('home')).toBeTruthy();
    expect(result.getPathname()).toBe('/');
    expect(mockReplace).not.toHaveBeenCalled();
  });

  test('keeps the native splash up from module scope', () => {
    expect(mockPreventAutoHide).toHaveBeenCalledTimes(1);
  });

  test('shows the themed boot screen, not a blank page, until preferences are hydrated', async () => {
    mockPreferences.isHydrated = false;

    await renderRouter(routes, { initialUrl: '/' });
    await act(async () => {});

    expect(screen.getByText('boot-screen')).toBeTruthy();
    expect(screen.queryByText('home')).toBeNull();
    expect(screen.queryByText('onboarding')).toBeNull();
    expect(mockHide).not.toHaveBeenCalled();
  });

  test('hides the native splash once preferences are hydrated', async () => {
    mockPreferences.hasCompletedOnboarding = true;

    await renderRouter(routes, { initialUrl: '/' });

    expect(await screen.findByText('home')).toBeTruthy();
    expect(mockHide).toHaveBeenCalledTimes(1);
  });
});
