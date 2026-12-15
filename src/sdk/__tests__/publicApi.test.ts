jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (fn: (...args: unknown[]) => void, ...args: unknown[]) =>
    fn(...args),
}));

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');

  return {
    __esModule: true,
    default: { View },
    Easing: { bezier: () => (value: number) => value },
    ReduceMotion: { System: 'system' },
    interpolate: (value: number) => value,
    useReducedMotion: () => false,
    useSharedValue: (initial: number) => ({
      get: () => initial,
      set: () => undefined,
    }),
    useAnimatedStyle: (updater: () => Record<string, unknown>) => updater(),
    withTiming: (toValue: number) => toValue,
    withSpring: (toValue: number) => toValue,
  };
});

jest.mock('react-native-gesture-handler', () => {
  const { View } = require('react-native');

  const createPanMock = () => {
    const pan = {
      activeOffsetY: () => pan,
      onUpdate: () => pan,
      onEnd: () => pan,
    };
    return pan;
  };

  return {
    Gesture: { Pan: createPanMock },
    GestureDetector: ({ children }: { children: unknown }) => children,
    GestureHandlerRootView: View,
  };
});

import * as TempestSDK from '@/sdk';

describe('Tempest SDK public API contract (@/sdk)', () => {
  it('exports all Theme & Styles tokens, helpers, and hooks', () => {
    expect(TempestSDK.Palette).toBeDefined();
    expect(TempestSDK.Spacing).toBeDefined();
    expect(TempestSDK.Radius).toBeDefined();
    expect(TempestSDK.TypographyScale).toBeDefined();
    expect(TempestSDK.Fonts).toBeDefined();
    expect(TempestSDK.Shadows).toBeDefined();
    expect(TempestSDK.lightTheme).toBeDefined();
    expect(TempestSDK.darkTheme).toBeDefined();
    expect(TempestSDK.themes).toBeDefined();
    expect(typeof TempestSDK.createTheme).toBe('function');
    expect(typeof TempestSDK.useTheme).toBe('function');
    expect(typeof TempestSDK.useThemeMode).toBe('function');
    expect(typeof TempestSDK.useStyles).toBe('function');
    expect(typeof TempestSDK.useColorScheme).toBe('function');
    expect(TempestSDK.ThemeModeContext).toBeDefined();
  });

  it('exports Providers, Preferences State, and Storage helpers', () => {
    expect(typeof TempestSDK.TempestProvider).toBe('function');
    expect(typeof TempestSDK.createNavigationTheme).toBe('function');
    expect(typeof TempestSDK.UserPreferencesProvider).toBe('function');
    expect(typeof TempestSDK.useUserPreferences).toBe('function');
    expect(TempestSDK.UserPreferencesContext).toBeDefined();
    expect(TempestSDK.DEFAULT_USER_PROFILE).toBeDefined();

    expect(typeof TempestSDK.createMemoryStorage).toBe('function');
    expect(typeof TempestSDK.createExpoStorage).toBe('function');
    expect(typeof TempestSDK.createStorageKey).toBe('function');
    expect(TempestSDK.STORAGE_KEYS).toBeDefined();
  });

  it('exports Hybrid Camera adapters, context, hook, and CameraPreview', () => {
    expect(typeof TempestSDK.createExpoImagePickerAdapter).toBe('function');
    expect(typeof TempestSDK.createMockCameraAdapter).toBe('function');
    expect(typeof TempestSDK.mapExpoPermissionStatus).toBe('function');
    expect(typeof TempestSDK.useCamera).toBe('function');
    expect(TempestSDK.CameraContext).toBeDefined();
    expect(typeof TempestSDK.CameraPreview).toBe('function');
  });

  it('exports Layouts, UI Primitives, and Composite Overlays', () => {
    expect(typeof TempestSDK.ScreenLayout).toBe('function');
    expect(typeof TempestSDK.AppTabs).toBe('function');

    expect(typeof TempestSDK.Alert).toBe('function');
    expect(typeof TempestSDK.AspectRatio).toBe('function');
    expect(typeof TempestSDK.Avatar).toBe('function');
    expect(typeof TempestSDK.AvatarGroup).toBe('function');
    expect(typeof TempestSDK.Badge).toBe('function');
    expect(typeof TempestSDK.Banner).toBe('function');
    expect(typeof TempestSDK.Button).toBe('function');
    expect(typeof TempestSDK.Card).toBe('function');
    expect(typeof TempestSDK.Center).toBe('function');
    expect(typeof TempestSDK.Checkbox).toBe('function');
    expect(typeof TempestSDK.Collapsible).toBe('function');
    expect(typeof TempestSDK.Divider).toBe('function');
    expect(typeof TempestSDK.EmptyState).toBe('function');
    expect(typeof TempestSDK.ErrorState).toBe('function');
    expect(typeof TempestSDK.ErrorText).toBe('function');
    expect(typeof TempestSDK.estimatePasswordStrength).toBe('function');
    expect(typeof TempestSDK.ExternalLink).toBe('function');
    expect(typeof TempestSDK.Image).toBe('function');
    expect(typeof TempestSDK.Input).toBe('function');
    expect(typeof TempestSDK.Label).toBe('function');
    expect(typeof TempestSDK.ListRow).toBe('function');
    expect(typeof TempestSDK.ListSection).toBe('function');
    expect(typeof TempestSDK.PasswordInput).toBe('function');
    expect(typeof TempestSDK.PinInput).toBe('function');
    expect(typeof TempestSDK.Progress).toBe('function');
    expect(typeof TempestSDK.Radio).toBe('function');
    expect(typeof TempestSDK.RadioGroup).toBe('function');
    expect(typeof TempestSDK.SegmentedControl).toBe('function');
    expect(typeof TempestSDK.Skeleton).toBe('function');
    expect(typeof TempestSDK.Spacer).toBe('function');
    expect(typeof TempestSDK.Spinner).toBe('function');
    expect(typeof TempestSDK.Switch).toBe('function');
    expect(typeof TempestSDK.Tag).toBe('function');
    expect(typeof TempestSDK.Textarea).toBe('function');
    expect(typeof TempestSDK.ThemedText).toBe('function');
    expect(typeof TempestSDK.ThemedView).toBe('function');
    expect(typeof TempestSDK.Toggle).toBe('function');
    expect(typeof TempestSDK.ToggleGroup).toBe('function');
    expect(typeof TempestSDK.ToggleGroupItem).toBe('function');

    expect(typeof TempestSDK.Accordion).toBe('function');
    expect(typeof TempestSDK.Money).toBe('function');
    expect(typeof TempestSDK.RatingStars).toBe('function');
    expect(typeof TempestSDK.RelativeTime).toBe('function');
    expect(typeof TempestSDK.SectionHeader).toBe('function');
    expect(typeof TempestSDK.Stat).toBe('function');
    expect(typeof TempestSDK.TruncateText).toBe('function');

    expect(typeof TempestSDK.ModalSheet).toBe('function');
  });

  it('exports App Flows and Utility / HTTP helpers', () => {
    expect(typeof TempestSDK.OnboardingScreen).toBe('function');
    expect(typeof TempestSDK.StepIndicator).toBe('function');
    expect(typeof TempestSDK.OnboardingSlide).toBe('function');

    expect(typeof TempestSDK.HomeShellScreen).toBe('function');
    expect(typeof TempestSDK.QuickActionCard).toBe('function');

    expect(typeof TempestSDK.SettingsShellScreen).toBe('function');
    expect(typeof TempestSDK.UserProfileCard).toBe('function');
    expect(typeof TempestSDK.EditProfileModal).toBe('function');

    expect(typeof TempestSDK.onlyDigits).toBe('function');
    expect(typeof TempestSDK.formatCpf).toBe('function');
    expect(typeof TempestSDK.formatPhoneBR).toBe('function');
    expect(typeof TempestSDK.HttpClient).toBe('function');
    expect(typeof TempestSDK.createHttpClient).toBe('function');
    expect(typeof TempestSDK.createInMemoryCsrfAdapter).toBe('function');
  });

  it('exports the ported state hooks', () => {
    expect(typeof TempestSDK.useAsync).toBe('function');
    expect(typeof TempestSDK.useCounter).toBe('function');
    expect(typeof TempestSDK.useDeepMemo).toBe('function');
    expect(typeof TempestSDK.useDisclosure).toBe('function');
    expect(typeof TempestSDK.useIsFirstRender).toBe('function');
    expect(typeof TempestSDK.useLatestRef).toBe('function');
    expect(typeof TempestSDK.usePrevious).toBe('function');
    expect(typeof TempestSDK.useStableCallback).toBe('function');
    expect(typeof TempestSDK.useToggle).toBe('function');
  });

  it('exports the ported timing hooks', () => {
    expect(typeof TempestSDK.useCountdown).toBe('function');
    expect(typeof TempestSDK.useDebounce).toBe('function');
    expect(typeof TempestSDK.useInterval).toBe('function');
    expect(typeof TempestSDK.useThrottle).toBe('function');
    expect(typeof TempestSDK.useTimeout).toBe('function');
    expect(typeof TempestSDK.useTypewriter).toBe('function');
  });

  it('exports the ported device hooks', () => {
    expect(typeof TempestSDK.notifyUserActivity).toBe('function');
    expect(typeof TempestSDK.useBreakpoint).toBe('function');
    expect(typeof TempestSDK.useClipboard).toBe('function');
    expect(typeof TempestSDK.useDocumentVisibility).toBe('function');
    expect(typeof TempestSDK.useGeolocation).toBe('function');
    expect(typeof TempestSDK.useIdle).toBe('function');
    expect(typeof TempestSDK.useLocalStorage).toBe('function');
    expect(typeof TempestSDK.useMediaQuery).toBe('function');
    expect(typeof TempestSDK.useOnline).toBe('function');
    expect(typeof TempestSDK.useWindowSize).toBe('function');
    expect(TempestSDK.BREAKPOINTS).toBeDefined();
  });

  it('exports the ported press and media hooks', () => {
    expect(typeof TempestSDK.pushToTalkKeyLabel).toBe('function');
    expect(typeof TempestSDK.useLongPress).toBe('function');
    expect(typeof TempestSDK.useLongPressHandlers).toBe('function');
    expect(typeof TempestSDK.useMediaDevices).toBe('function');
    expect(typeof TempestSDK.useMediaPermission).toBe('function');
    expect(typeof TempestSDK.usePushToTalk).toBe('function');
    expect(TempestSDK.DEFAULT_PUSH_TO_TALK_KEY).toBeDefined();
    expect(TempestSDK.PUSH_TO_TALK_KEYS).toBeDefined();
  });

  it('exports the ported accessibility hooks', () => {
    expect(typeof TempestSDK.announce).toBe('function');
    expect(typeof TempestSDK.clearAnnouncer).toBe('function');
    expect(typeof TempestSDK.useAnnounce).toBe('function');
  });

  it('exports the ported collection hooks', () => {
    expect(typeof TempestSDK.moveItem).toBe('function');
    expect(typeof TempestSDK.useClientFilter).toBe('function');
    expect(typeof TempestSDK.useDraftFilters).toBe('function');
    expect(typeof TempestSDK.useListState).toBe('function');
    expect(typeof TempestSDK.useMap).toBe('function');
    expect(typeof TempestSDK.usePagination).toBe('function');
    expect(typeof TempestSDK.useQueue).toBe('function');
    expect(typeof TempestSDK.useSet).toBe('function');
    expect(typeof TempestSDK.useSortable).toBe('function');
  });
});
