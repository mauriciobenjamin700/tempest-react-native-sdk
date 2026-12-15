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
import * as TempestTesting from '@/sdk/testing';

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

  it('exports Telemetry adapters, reporter and provider', () => {
    expect(TempestSDK.consoleTelemetryAdapter).toBeDefined();
    expect(typeof TempestSDK.createAppErrorReporter).toBe('function');
    expect(typeof TempestSDK.createAppErrorTelemetryAdapter).toBe('function');
    expect(typeof TempestSDK.createDeviceFacts).toBe('function');
    expect(typeof TempestSDK.createPostHogTelemetryAdapter).toBe('function');
    expect(typeof TempestSDK.createSentryTelemetryAdapter).toBe('function');
    expect(typeof TempestSDK.describeAppError).toBe('function');
    expect(typeof TempestSDK.TelemetryProvider).toBe('function');
    expect(typeof TempestSDK.useTelemetry).toBe('function');
  });

  it('exports Performance monitor, profiler and helpers', () => {
    expect(typeof TempestSDK.cachedResponseBytes).toBe('function');
    expect(typeof TempestSDK.createInferenceProfiler).toBe('function');
    expect(typeof TempestSDK.createPerfMonitor).toBe('function');
    expect(typeof TempestSDK.formatDurationMs).toBe('function');
    expect(typeof TempestSDK.perfReportToEvent).toBe('function');
    expect(typeof TempestSDK.readDeviceProfile).toBe('function');
    expect(typeof TempestSDK.usePerfMonitor).toBe('function');
  });

  it('exports the Tabular compact predictor and its errors', () => {
    expect(typeof TempestSDK.CompactPredictor).toBe('function');
    expect(typeof TempestSDK.CompactFormatError).toBe('function');
    expect(typeof TempestSDK.FeatureShapeError).toBe('function');
    expect(typeof TempestSDK.InferenceError).toBe('function');
    expect(typeof TempestSDK.ModelFetchError).toBe('function');
    expect(typeof TempestSDK.ModelLoadError).toBe('function');
    expect(typeof TempestSDK.TabularError).toBe('function');
    expect(typeof TempestSDK.UnsupportedGraphError).toBe('function');
    expect(TempestSDK.SUPPORTED_COMPACT_SCHEMA).toBe(1);
  });

  it('exports the Icon components, registry and name helpers', () => {
    expect(typeof TempestSDK.Icon).toBe('function');
    expect(typeof TempestSDK.IconPicker).toBe('function');
    expect(typeof TempestSDK.IconProvider).toBe('function');
    expect(typeof TempestSDK.createIconRegistry).toBe('function');
    expect(typeof TempestSDK.useIcon).toBe('function');
    expect(typeof TempestSDK.useIconContext).toBe('function');
    expect(typeof TempestSDK.registerIcons).toBe('function');
    expect(typeof TempestSDK.peekIcon).toBe('function');
    expect(typeof TempestSDK.iconStatus).toBe('function');
    expect(typeof TempestSDK.loadIcon).toBe('function');
    expect(typeof TempestSDK.preloadIcons).toBe('function');
    expect(typeof TempestSDK.subscribeToIconErrors).toBe('function');
    expect(typeof TempestSDK.isIconName).toBe('function');
    expect(typeof TempestSDK.normalizeIconName).toBe('function');
    expect(typeof TempestSDK.resolveIconAlias).toBe('function');
    expect(typeof TempestSDK.validateIconName).toBe('function');
    expect(typeof TempestSDK.fromMaterialSymbol).toBe('function');
    expect(TempestSDK.materialToLucide.build).toBe('wrench');
    expect(TempestSDK.iconNames).toContain('house');
    expect(TempestSDK.iconAliases['alert-circle']).toBe('circle-exclamation-point');
    expect(TempestSDK.MATERIAL_SYMBOL_FALLBACK).toBe('circle-question-mark');
  });

  it('exports the pure Vision pre/post-processing helpers', () => {
    expect(typeof TempestSDK.BoundingBox).toBe('function');
    expect(typeof TempestSDK.softmax).toBe('function');
    expect(typeof TempestSDK.topK).toBe('function');
    expect(typeof TempestSDK.nms).toBe('function');
    expect(typeof TempestSDK.batchedNms).toBe('function');
    expect(typeof TempestSDK.decodeYolo).toBe('function');
    expect(typeof TempestSDK.decodeYoloAnchors).toBe('function');
    expect(typeof TempestSDK.defaultLabels).toBe('function');
    expect(typeof TempestSDK.resolveLabels).toBe('function');
    expect(typeof TempestSDK.isUltralyticsClassifier).toBe('function');
    expect(typeof TempestSDK.resolveNormalization).toBe('function');
    expect(typeof TempestSDK.OrtVisionError).toBe('function');
    expect(typeof TempestSDK.LabelMapError).toBe('function');
    expect(TempestSDK.COCO_CLASSES).toHaveLength(80);
    expect(TempestSDK.IMAGENET_MEAN).toEqual([0.485, 0.456, 0.406]);
    expect(TempestSDK.IMAGENET_STD).toEqual([0.229, 0.224, 0.225]);
    expect(TempestSDK.IDENTITY_MEAN).toEqual([0, 0, 0]);
    expect(TempestSDK.IDENTITY_STD).toEqual([1, 1, 1]);
    expect(TempestSDK.CUSTOM_NORMALIZATION).toBe('custom');
  });

  it('exports AppProviders and the Expo Router helpers', () => {
    expect(typeof TempestSDK.AppProviders).toBe('function');
    expect(typeof TempestSDK.RouteGuard).toBe('function');
    expect(typeof TempestSDK.useReturnTo).toBe('function');
    expect(typeof TempestSDK.useUrlState).toBe('function');
  });

  it('keeps the testing helpers out of the root and in the testing entry', () => {
    expect(typeof TempestTesting.createMockHandlers).toBe('function');
    expect(typeof TempestTesting.createTempestWrapper).toBe('function');
    expect(typeof TempestTesting.renderWithTempestProviders).toBe('function');
    expect('renderWithTempestProviders' in TempestSDK).toBe(false);
  });
});
