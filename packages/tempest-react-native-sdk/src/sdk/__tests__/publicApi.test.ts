import * as Core from '..';
import * as Entry_access from '../access';
import * as Entry_animated from '../animated';
import * as Entry_audio from '../audio';
import * as Entry_auth from '../auth';
import * as Entry_br from '../br';
import * as Entry_camera from '../camera';
import * as Entry_capture from '../capture';
import * as Entry_charts from '../charts';
import * as Entry_data from '../data';
import * as Entry_error_boundary from '../error-boundary';
import * as Entry_feature_flags from '../feature-flags';
import * as Entry_forms from '../forms';
import * as Entry_geo from '../geo';
import * as Entry_hooks from '../hooks';
import * as Entry_http from '../http';
import * as Entry_i18n from '../i18n';
import * as Entry_icons from '../icons';
import * as Entry_imaging from '../imaging';
import * as Entry_layouts from '../layouts';
import * as Entry_logger from '../logger';
import * as Entry_media from '../media';
import * as Entry_oauth from '../oauth';
import * as Entry_offline from '../offline';
import * as Entry_payments from '../payments';
import * as Entry_perf from '../perf';
import * as Entry_push from '../push';
import * as Entry_query from '../query';
import * as Entry_router from '../router';
import * as Entry_screens from '../screens';
import * as Entry_share from '../share';
import * as Entry_speech from '../speech';
import * as Entry_sse from '../sse';
import * as Entry_store from '../store';
import * as Entry_tabular from '../tabular';
import * as Entry_telemetry from '../telemetry';
import * as Entry_ui from '../ui';
import * as Entry_utils from '../utils';
import * as Entry_vision from '../vision';
import * as Entry_webrtc from '../webrtc';
import * as Entry_ws from '../ws';
import * as TempestTesting from '../testing';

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

/** Every cross-platform subpath merged, so one contract covers the whole surface. */
const TempestSDK = {
  ...Core,
  ...Entry_access,
  ...Entry_animated,
  ...Entry_audio,
  ...Entry_auth,
  ...Entry_br,
  ...Entry_camera,
  ...Entry_capture,
  ...Entry_charts,
  ...Entry_data,
  ...Entry_error_boundary,
  ...Entry_feature_flags,
  ...Entry_forms,
  ...Entry_geo,
  ...Entry_hooks,
  ...Entry_http,
  ...Entry_i18n,
  ...Entry_icons,
  ...Entry_imaging,
  ...Entry_layouts,
  ...Entry_logger,
  ...Entry_media,
  ...Entry_oauth,
  ...Entry_offline,
  ...Entry_payments,
  ...Entry_perf,
  ...Entry_push,
  ...Entry_query,
  ...Entry_router,
  ...Entry_screens,
  ...Entry_share,
  ...Entry_speech,
  ...Entry_sse,
  ...Entry_store,
  ...Entry_tabular,
  ...Entry_telemetry,
  ...Entry_ui,
  ...Entry_utils,
  ...Entry_vision,
  ...Entry_webrtc,
  ...Entry_ws,
};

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
    expect(typeof TempestSDK.contrastRatio).toBe('function');
    expect(typeof TempestSDK.createColorScale).toBe('function');
    expect(typeof TempestSDK.hexToOklch).toBe('function');
    expect(typeof TempestSDK.hexToRgb).toBe('function');
    expect(typeof TempestSDK.hexToRgbaString).toBe('function');
    expect(typeof TempestSDK.oklchToHex).toBe('function');
    expect(typeof TempestSDK.readableForeground).toBe('function');
    expect(typeof TempestSDK.relativeLuminance).toBe('function');
    expect(typeof TempestSDK.rgbToHex).toBe('function');
    expect(typeof TempestSDK.themeContrast).toBe('function');
    expect(typeof TempestSDK.getThemePreset).toBe('function');
    expect(TempestSDK.themePresets).toBeDefined();
    expect(TempestSDK.THEME_STATUSES).toBeDefined();
    expect(TempestSDK.RADIUS_PRESETS).toBeDefined();
    expect(TempestSDK.SpaceScale).toBeDefined();
    expect(TempestSDK.ZIndex).toBeDefined();
    expect(TempestSDK.Breakpoints).toBeDefined();
    expect(TempestSDK.FocusRing).toBeDefined();
    expect(TempestSDK.Motion).toBeDefined();
  });

  it('exports Providers, Preferences State, and Storage helpers', () => {
    expect(typeof TempestSDK.TempestProvider).toBe('function');
    expect(typeof Core.ThemeScope).toBe('function');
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
    expect(new TempestSDK.CameraCaptureError('not-ready', 'x').code).toBe('not-ready');
    expect(typeof TempestSDK.estimateSceneLight).toBe('function');
    expect(TempestSDK.DEFAULT_LOW_LIGHT_LUX).toBe(50);
  });

  it('exports Layouts, UI Primitives, and Composite Overlays', () => {
    expect(typeof TempestSDK.ScreenLayout).toBe('function');
    expect(typeof TempestSDK.AppTabs).toBe('function');
    expect(typeof TempestSDK.BootScreen).toBe('function');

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
    expect(typeof TempestSDK.ListTile).toBe('function');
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

    expect(typeof TempestSDK.BottomSheet).toBe('function');
    expect(typeof TempestSDK.Chat).toBe('function');
    expect(typeof TempestSDK.ChatBubble).toBe('function');
    expect(typeof TempestSDK.ChatComposer).toBe('function');
    expect(typeof TempestSDK.receiptLabel).toBe('function');
    expect(typeof TempestSDK.resolveReceiptState).toBe('function');
    expect(TempestSDK.DEFAULT_GROUP_WINDOW_MS).toBe(300000);
    expect(typeof TempestSDK.AIChat).toBe('function');
    expect(typeof TempestSDK.AIChatComposer).toBe('function');
    expect(typeof TempestSDK.AIChatTurn).toBe('function');
    expect(typeof TempestSDK.aiChatStrings).toBe('function');
    expect(typeof TempestSDK.isGenerating).toBe('function');
    expect(typeof TempestSDK.lastAssistantId).toBe('function');
    expect(typeof TempestSDK.roleLabel).toBe('function');
    expect(typeof TempestSDK.tailSignature).toBe('function');
    expect(typeof TempestSDK.turnTime).toBe('function');
    expect(typeof TempestSDK.visibleTurns).toBe('function');
    expect(typeof TempestSDK.useAIChatStream).toBe('function');
    expect(typeof TempestSDK.AuthForm).toBe('function');
    expect(typeof TempestSDK.LoginForm).toBe('function');
    expect(typeof TempestSDK.SignUpForm).toBe('function');
    expect(typeof TempestSDK.ForgotPasswordForm).toBe('function');
    expect(typeof TempestSDK.ResetPasswordForm).toBe('function');
    expect(typeof TempestSDK.authEmail).toBe('function');
    expect(typeof TempestSDK.authPassword).toBe('function');
    expect(typeof TempestSDK.createAuthSchemas).toBe('function');
    expect(typeof TempestSDK.loginSchema.safeParse).toBe('function');
    expect(typeof TempestSDK.signUpSchema.safeParse).toBe('function');
    expect(typeof TempestSDK.forgotPasswordSchema.safeParse).toBe('function');
    expect(typeof TempestSDK.resetPasswordSchema.safeParse).toBe('function');
    expect(TempestSDK.LOGIN_FIELDS).toHaveLength(2);
    expect(TempestSDK.SIGN_UP_FIELDS).toHaveLength(3);
    expect(TempestSDK.FORGOT_PASSWORD_FIELDS).toHaveLength(1);
    expect(TempestSDK.RESET_PASSWORD_FIELDS).toHaveLength(2);
    expect(TempestSDK.DEFAULT_AUTH_FORM_LABELS.divider).toBe('ou');
    expect(typeof TempestSDK.AuthPage).toBe('function');
    expect(typeof TempestSDK.Stepper).toBe('function');
    expect(typeof TempestSDK.Wizard).toBe('function');
    expect(typeof TempestSDK.Pagination).toBe('function');
    expect(typeof TempestSDK.Carousel).toBe('function');
    expect(typeof TempestSDK.Calendar).toBe('function');
    expect(typeof TempestSDK.DateRangePicker).toBe('function');
    expect(typeof TempestSDK.DatePicker).toBe('function');
    expect(typeof TempestSDK.TimePicker).toBe('function');
    expect(typeof TempestSDK.Select).toBe('function');
    expect(typeof TempestSDK.MultiSelect).toBe('function');
    expect(typeof TempestSDK.Combobox).toBe('function');
    expect(typeof TempestSDK.ChipInput).toBe('function');
    expect(typeof TempestSDK.SearchBar).toBe('function');
    expect(typeof TempestSDK.toOptions).toBe('function');
    expect(typeof TempestSDK.withAllOption).toBe('function');
    expect(typeof TempestSDK.withEmptyOption).toBe('function');
    expect(typeof TempestSDK.useOptionLabels).toBe('function');
    expect(TempestSDK.ALL_OPTION_VALUE).toBe('all');
    expect(typeof TempestSDK.RangeSlider).toBe('function');
    expect(typeof TempestSDK.Slider).toBe('function');
    expect(typeof TempestSDK.StepperInput).toBe('function');
    expect(typeof TempestSDK.DataList).toBe('function');
    expect(typeof TempestSDK.VirtualList).toBe('function');
    expect(typeof TempestSDK.Masonry).toBe('function');
    expect(typeof TempestSDK.DescriptionList).toBe('function');
    expect(typeof TempestSDK.Timeline).toBe('function');
    expect(typeof TempestSDK.TreeView).toBe('function');
    expect(typeof TempestSDK.Transfer).toBe('function');
    expect(typeof TempestSDK.FilterBar).toBe('function');
    expect(typeof TempestSDK.applyFilters).toBe('function');
    expect(typeof TempestSDK.describeFilter).toBe('function');
    expect(typeof TempestSDK.filtersFromSearchParams).toBe('function');
    expect(typeof TempestSDK.filtersToQueryParams).toBe('function');
    expect(typeof TempestSDK.filtersToSearchParams).toBe('function');
    expect(typeof TempestSDK.operatorsFor).toBe('function');
    expect(typeof TempestSDK.FilterPanel).toBe('function');
    expect(typeof TempestSDK.ContextMenu).toBe('function');
    expect(typeof TempestSDK.DropdownMenu).toBe('function');
    expect(typeof TempestSDK.FloatingActionButton).toBe('function');
    expect(typeof TempestSDK.Lightbox).toBe('function');
    expect(typeof TempestSDK.OfflineIndicator).toBe('function');
    expect(typeof TempestSDK.Popover).toBe('function');
    expect(typeof TempestSDK.RefreshIndicator).toBe('function');
    expect(typeof TempestSDK.SyncStatusBadge).toBe('function');
    expect(typeof TempestSDK.Tooltip).toBe('function');
    expect(typeof TempestSDK.Tour).toBe('function');
    expect(typeof TempestSDK.TourTarget).toBe('function');
    expect(typeof TempestSDK.Modal).toBe('function');
    expect(typeof TempestSDK.ConfirmDialog).toBe('function');
    expect(typeof TempestSDK.Drawer).toBe('function');
    expect(typeof TempestSDK.ModalsProvider).toBe('function');
    expect(typeof TempestSDK.useModals).toBe('function');
    expect(typeof TempestSDK.ToastProvider).toBe('function');
    expect(typeof TempestSDK.useToast).toBe('function');
    expect(typeof TempestSDK.NotificationCenter).toBe('function');
    expect(typeof TempestSDK.useNotificationInbox).toBe('function');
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
    expect(typeof TempestSDK.ErrorBoundary).toBe('function');
    expect(typeof TempestSDK.useErrorHandler).toBe('function');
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
    expect(TempestSDK.EXECUTORCH_PACKAGE).toBe('react-native-executorch');
    expect(TempestSDK.EXECUTORCH_BLOB_UTIL_PACKAGE).toBe('react-native-blob-util');
    expect(typeof TempestSDK.isExecuTorchRuntimeAvailable).toBe('function');
    expect(typeof TempestSDK.loadExecuTorchRuntime).toBe('function');
    expect(typeof TempestSDK.ExecuTorchRuntimeUnavailableError).toBe('function');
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

  it('exports the AppProviders theme options type', () => {
    const themeOptions: Core.AppProvidersThemeOptions = { defaultTheme: 'dark' };
    const props: Omit<Core.AppProvidersProps, 'children'> = {
      theme: themeOptions,
      query: false,
    };
    expect(props.theme).toEqual({ defaultTheme: 'dark' });
  });

  it('keeps the testing helpers out of the root and in the testing entry', () => {
    expect(typeof TempestTesting.createMockHandlers).toBe('function');
    expect(typeof TempestTesting.createTempestWrapper).toBe('function');
    expect(typeof TempestTesting.renderWithTempestProviders).toBe('function');
    expect('renderWithTempestProviders' in TempestSDK).toBe(false);
  });

  it('exports the Realtime transports', () => {
    expect(typeof TempestSDK.createWebSocket).toBe('function');
    expect(TempestSDK.HEARTBEAT_CLOSE_CODE).toBe(4408);
    expect(typeof TempestSDK.isRejectionCloseCode).toBe('function');
    expect(typeof TempestSDK.useWebSocket).toBe('function');
    expect(typeof TempestSDK.createEventStream).toBe('function');
    expect(typeof TempestSDK.createTicketEventStream).toBe('function');
    expect(typeof TempestSDK.isRetriableTicketError).toBe('function');
    expect(typeof TempestSDK.useEventStream).toBe('function');
    expect(typeof TempestSDK.useTicketEventStream).toBe('function');
  });

  it('exports Feature Flags', () => {
    expect(typeof TempestSDK.FeatureFlagsProvider).toBe('function');
    expect(typeof TempestSDK.createInMemoryFlags).toBe('function');
    expect(typeof TempestSDK.createGrowthBookFeatureFlagsAdapter).toBe('function');
    expect(typeof TempestSDK.createLaunchDarklyFeatureFlagsAdapter).toBe('function');
    expect(typeof TempestSDK.useFeatureFlag).toBe('function');
    expect(typeof TempestSDK.useFlagValue).toBe('function');
  });

  it('exports Payments', () => {
    expect(typeof TempestSDK.describeCardCharge).toBe('function');
    expect(typeof TempestSDK.formatPixRemaining).toBe('function');
    expect(typeof TempestSDK.isFinalPaymentStatus).toBe('function');
    expect(typeof TempestSDK.CARD_STATUS_DETAIL_MESSAGES).toBe('object');
    expect(typeof TempestSDK.PixCheckout).toBe('function');
    expect(typeof TempestSDK.usePixCharge).toBe('function');
  });

  it('exports WebRTC helpers', () => {
    expect(typeof TempestSDK.tuneOpus).toBe('function');
    expect(typeof TempestSDK.setTunedLocalDescription).toBe('function');
    expect(typeof TempestSDK.setSenderBitrate).toBe('function');
    expect(typeof TempestSDK.createLinkStatsSampler).toBe('function');
    expect(typeof TempestSDK.readAvailableOutgoingKbps).toBe('function');
    expect(typeof TempestSDK.readQualityLimitation).toBe('function');
    expect(typeof TempestSDK.readRelayed).toBe('function');
    expect(typeof TempestSDK.readRoundTripMs).toBe('function');
    expect(typeof TempestSDK.scaleForRoom).toBe('function');
    expect(typeof TempestSDK.resolveDegradation).toBe('function');
    expect(typeof TempestSDK.useLinkStats).toBe('function');
    expect(typeof TempestSDK.createPeerMesh).toBe('function');
    expect(typeof TempestSDK.getUserMedia).toBe('function');
    expect(typeof TempestSDK.enumerateMediaDevices).toBe('function');
    expect(typeof TempestSDK.getDisplayMedia).toBe('function');
    expect(typeof TempestSDK.isScreenCaptureSupported).toBe('function');
    expect(typeof TempestSDK.ScreenCaptureUnavailableError).toBe('function');
    expect(typeof TempestSDK.useScreenCapture).toBe('function');
    expect(typeof TempestSDK.stopMediaStream).toBe('function');
    expect(typeof TempestSDK.classifyMediaError).toBe('function');
    expect(typeof TempestSDK.isWebRtcAvailable).toBe('function');
    expect(typeof TempestSDK.WebRtcUnavailableError).toBe('function');
    expect(TempestSDK.WEBRTC_PACKAGE).toBe('react-native-webrtc');
    expect(TempestSDK.WEBRTC_CONFIG_PLUGIN).toBe('@config-plugins/react-native-webrtc');
    expect(typeof TempestSDK.useUserMedia).toBe('function');
    expect(typeof TempestSDK.MediaStreamView).toBe('function');
  });

  it('exports the geo module and usePositionTracker', () => {
    expect(typeof TempestSDK.bearingDeg).toBe('function');
    expect(typeof TempestSDK.boundingBox).toBe('function');
    expect(typeof TempestSDK.boundsCenter).toBe('function');
    expect(typeof TempestSDK.clampLatitude).toBe('function');
    expect(typeof TempestSDK.createOSRMBackend).toBe('function');
    expect(typeof TempestSDK.RoutingError).toBe('function');
    expect(typeof TempestSDK.createPositionTracker).toBe('function');
    expect(typeof TempestSDK.createRoadGraph).toBe('function');
    expect(typeof TempestSDK.createRoadMatcher).toBe('function');
    expect(TempestSDK.DEFAULT_CAR_SPEED_KMH).toBeDefined();
    expect(TempestSDK.DEFAULT_CIRCUITY_FACTOR).toBeDefined();
    expect(TempestSDK.DEFAULT_MODE_DURATION_FACTORS).toBeDefined();
    expect(TempestSDK.EARTH_RADIUS_KM).toBeDefined();
    expect(typeof TempestSDK.estimateTravel).toBe('function');
    expect(typeof TempestSDK.expandBounds).toBe('function');
    expect(typeof TempestSDK.fitProjection).toBe('function');
    expect(typeof TempestSDK.haversineKm).toBe('function');
    expect(typeof TempestSDK.isCoordinate).toBe('function');
    expect(typeof TempestSDK.isValidLatitude).toBe('function');
    expect(typeof TempestSDK.isValidLongitude).toBe('function');
    expect(typeof TempestSDK.matchToRoads).toBe('function');
    expect(typeof TempestSDK.normalizeLongitude).toBe('function');
    expect(typeof TempestSDK.pathLengthKm).toBe('function');
    expect(TempestSDK.POSITION_PERMISSION_DENIED).toBeDefined();
    expect(TempestSDK.POSITION_UNAVAILABLE).toBeDefined();
    expect(typeof TempestSDK.projectMercator).toBe('function');
    expect(typeof TempestSDK.TrajectoryMap).toBe('function');
    expect(TempestSDK.ROAD_MATCH_DEFAULTS).toBeDefined();
    expect(TempestSDK.ROAD_MATCHER_DEFAULT_LAG).toBeDefined();
    expect(typeof TempestSDK.toRadians).toBe('function');
    expect(typeof TempestSDK.unprojectMercator).toBe('function');
    expect(typeof TempestSDK.usePositionTracker).toBe('function');
  });

  it('exports the access module', () => {
    expect(typeof TempestSDK.AccessControlProvider).toBe('function');
    expect(typeof TempestSDK.Can).toBe('function');
    expect(typeof TempestSDK.createRoleAccessControl).toBe('function');
    expect(typeof TempestSDK.permissionsFromToken).toBe('function');
    expect(typeof TempestSDK.useAccessControl).toBe('function');
    expect(typeof TempestSDK.useCan).toBe('function');
  });

  it('exports the auth module with secure storage', () => {
    expect(typeof TempestSDK.AuthGuard).toBe('function');
    expect(typeof TempestSDK.createAuthStore).toBe('function');
    expect(typeof TempestSDK.createRefreshQueue).toBe('function');
    expect(typeof TempestSDK.createSecureStorage).toBe('function');
    expect(typeof TempestSDK.decodeJWT).toBe('function');
    expect(typeof TempestSDK.isJWTExpired).toBe('function');
    expect(typeof TempestSDK.toSecureStoreKey).toBe('function');
    expect(typeof TempestSDK.lazyWithRetry).toBe('function');
    expect(typeof TempestSDK.SessionSupersededError).toBe('function');
    expect(typeof TempestSDK.withSession).toBe('function');
  });

  it('exports the oauth module and GoogleSignIn', () => {
    expect(typeof TempestSDK.exchangeOAuthCallback).toBe('function');
    expect(typeof TempestSDK.OAuthCallbackError).toBe('function');
    expect(typeof TempestSDK.readOAuthCallbackParams).toBe('function');
    expect(typeof TempestSDK.useOAuthCallback).toBe('function');
    expect(typeof TempestSDK.GoogleSignIn).toBe('function');
  });

  it('exports the push module and hooks', () => {
    expect(typeof TempestSDK.addPushNotificationListener).toBe('function');
    expect(typeof TempestSDK.addPushResponseListener).toBe('function');
    expect(typeof TempestSDK.configureForegroundNotifications).toBe('function');
    expect(typeof TempestSDK.ExpoPushClient).toBe('function');
    expect(typeof TempestSDK.isPushSupported).toBe('function');
    expect(typeof TempestSDK.mapPushPermission).toBe('function');
    expect(typeof TempestSDK.PushPermissionDeniedError).toBe('function');
    expect(typeof TempestSDK.PushTokenUnavailableError).toBe('function');
    expect(typeof TempestSDK.PushUnsubscribeError).toBe('function');
    expect(typeof TempestSDK.PushUnsupportedError).toBe('function');
    expect(typeof TempestSDK.urlBase64ToUint8Array).toBe('function');
    expect(typeof TempestSDK.usePushNotificationListeners).toBe('function');
    expect(typeof TempestSDK.usePushSubscription).toBe('function');
  });

  it('exports the share module and useShare', () => {
    expect(typeof TempestSDK.isShareSupported).toBe('function');
    expect(typeof TempestSDK.share).toBe('function');
    expect(typeof TempestSDK.shareText).toBe('function');
    expect(typeof TempestSDK.writeToClipboard).toBe('function');
    expect(typeof TempestSDK.useShare).toBe('function');
  });

  it('exports the offline module and hooks', () => {
    expect(typeof TempestSDK.createOfflineSync).toBe('function');
    expect(typeof TempestSDK.higherVersionWins).toBe('function');
    expect(typeof TempestSDK.isNetworkStateOnline).toBe('function');
    expect(typeof TempestSDK.isQuotaExceededError).toBe('function');
    expect(typeof TempestSDK.lastWriteWins).toBe('function');
    expect(typeof TempestSDK.StorageFullError).toBe('function');
    expect(typeof TempestSDK.watchNetwork).toBe('function');
    expect(typeof TempestSDK.useOfflineSync).toBe('function');
    expect(typeof TempestSDK.useSyncStatus).toBe('function');
  });

  it('exports text-to-speech', () => {
    expect(typeof TempestSDK.canPauseSpeech).toBe('function');
    expect(typeof TempestSDK.getSpeechVoices).toBe('function');
    expect(typeof TempestSDK.isSpeaking).toBe('function');
    expect(typeof TempestSDK.pauseSpeaking).toBe('function');
    expect(typeof TempestSDK.resumeSpeaking).toBe('function');
    expect(typeof TempestSDK.speak).toBe('function');
    expect(typeof TempestSDK.stopSpeaking).toBe('function');
    expect(typeof TempestSDK.useTextToSpeech).toBe('function');
  });

  it('exports the imaging module and hooks', () => {
    expect(typeof TempestSDK.base64ByteLength).toBe('function');
    expect(typeof TempestSDK.bestSupportedType).toBe('function');
    expect(typeof TempestSDK.compressToTarget).toBe('function');
    expect(typeof TempestSDK.createThumbnails).toBe('function');
    expect(typeof TempestSDK.cropImage).toBe('function');
    expect(TempestSDK.DEFAULT_BACKGROUND).toBeDefined();
    expect(TempestSDK.DEFAULT_QUALITY).toBeDefined();
    expect(typeof TempestSDK.encodeImage).toBe('function');
    expect(typeof TempestSDK.flipImage).toBe('function');
    expect(typeof TempestSDK.ImageDecodeError).toBe('function');
    expect(typeof TempestSDK.ImageEncodeError).toBe('function');
    expect(typeof TempestSDK.ImagingError).toBe('function');
    expect(typeof TempestSDK.ImagingUnavailableError).toBe('function');
    expect(typeof TempestSDK.layoutResize).toBe('function');
    expect(typeof TempestSDK.measurePhotoLuminance).toBe('function');
    expect(typeof TempestSDK.readImageInfo).toBe('function');
    expect(typeof TempestSDK.resizeImage).toBe('function');
    expect(typeof TempestSDK.rotateImage).toBe('function');
    expect(typeof TempestSDK.supportsImageType).toBe('function');
    expect(typeof TempestSDK.UnsupportedImageTypeError).toBe('function');
    expect(typeof TempestSDK.useImagePreview).toBe('function');
    expect(typeof TempestSDK.useImageProcessing).toBe('function');
  });

  it('exports the audio module and hooks', () => {
    expect(typeof TempestSDK.createAudioPlayer).toBe('function');
    expect(typeof TempestSDK.formatDuration).toBe('function');
    expect(typeof TempestSDK.isMediaCaptureSupported).toBe('function');
    expect(typeof TempestSDK.meteringToLevel).toBe('function');
    expect(typeof TempestSDK.playAudio).toBe('function');
    expect(typeof TempestSDK.requestMicrophoneAccess).toBe('function');
    expect(typeof TempestSDK.stopAudio).toBe('function');
    expect(typeof TempestSDK.useAudio).toBe('function');
    expect(typeof TempestSDK.useAudioRecorder).toBe('function');
    expect(typeof TempestSDK.useMicrophone).toBe('function');
  });

  it('exports the capture helpers and hooks', () => {
    expect(TempestSDK.ALL_BARCODE_FORMATS).toBeDefined();
    expect(TempestSDK.DEFAULT_BARCODE_FORMATS).toBeDefined();
    expect(TempestSDK.LUMINANCE_SAMPLE_MAX_EDGE).toBe(256);
    expect(typeof TempestSDK.computeImageLuminance).toBe('function');
    expect(typeof TempestSDK.isLuminanceAcceptable).toBe('function');
    expect(typeof TempestSDK.LowLuminanceError).toBe('function');
    expect(typeof Entry_capture.computeImageLuminance).toBe('function');
    expect(typeof Entry_vision.computeImageLuminance).toBe('function');
    expect(typeof TempestSDK.normalizeBarcode).toBe('function');
    expect(typeof TempestSDK.toExpoBarcodeTypes).toBe('function');
    expect(typeof TempestSDK.useTorch).toBe('function');
  });

  it('exports the Services Core modules', () => {
    expect(typeof TempestSDK.createLogger).toBe('function');
    expect(typeof TempestSDK.consoleSink).toBe('function');
    expect(typeof TempestSDK.createLogBuffer).toBe('function');
    expect(typeof TempestSDK.createBufferSink).toBe('function');
    expect(typeof TempestSDK.filterLogEntries).toBe('function');
    expect(typeof TempestSDK.formatLogEntry).toBe('function');
    expect(typeof TempestSDK.formatLogTimestamp).toBe('function');
    expect(typeof TempestSDK.serializeLogContext).toBe('function');
    expect(typeof TempestSDK.createWebSocketLogSink).toBe('function');
    expect(typeof TempestSDK.createHttpLogSink).toBe('function');
    expect(typeof TempestSDK.useLogEntries).toBe('function');
    expect(typeof TempestSDK.LogViewer).toBe('function');
    expect(typeof TempestSDK.LogOverlay).toBe('function');
    const logViewerLabels: Entry_logger.LogViewerLabels = {
      copy: 'Copy',
      copied: 'Copied',
      clear: 'Clear',
      close: 'Close',
      filterPlaceholder: 'Filter logs...',
      empty: 'No logs match the current filter.',
    };
    expect(Object.keys(logViewerLabels)).toHaveLength(6);
    expect(typeof TempestSDK.createStore).toBe('function');
    expect(typeof TempestSDK.createSelectors).toBe('function');
    expect(typeof TempestSDK.assertNever).toBe('function');
    expect(typeof TempestSDK.camelCase).toBe('function');
    expect(typeof TempestSDK.capitalize).toBe('function');
    expect(typeof TempestSDK.chunk).toBe('function');
    expect(typeof TempestSDK.clamp).toBe('function');
    expect(typeof TempestSDK.compareValues).toBe('function');
    expect(typeof TempestSDK.debounce).toBe('function');
    expect(typeof TempestSDK.deepMerge).toBe('function');
    expect(typeof TempestSDK.foldText).toBe('function');
    expect(typeof TempestSDK.formatBytes).toBe('function');
    expect(typeof TempestSDK.formatCents).toBe('function');
    expect(typeof TempestSDK.formatCompactNumber).toBe('function');
    expect(typeof TempestSDK.formatCPF).toBe('function');
    expect(typeof TempestSDK.formatCurrency).toBe('function');
    expect(typeof TempestSDK.formatDate).toBe('function');
    expect(typeof TempestSDK.formatDateForInput).toBe('function');
    expect(typeof TempestSDK.formatDateTime).toBe('function');
    expect(typeof TempestSDK.formatDateTimeForInput).toBe('function');
    expect(typeof TempestSDK.formatPercent).toBe('function');
    expect(typeof TempestSDK.formatPhone).toBe('function');
    expect(typeof TempestSDK.formatTime).toBe('function');
    expect(typeof TempestSDK.groupBy).toBe('function');
    expect(typeof TempestSDK.isDefined).toBe('function');
    expect(typeof TempestSDK.isEmpty).toBe('function');
    expect(typeof TempestSDK.isNumber).toBe('function');
    expect(typeof TempestSDK.isPlainObject).toBe('function');
    expect(typeof TempestSDK.isString).toBe('function');
    expect(typeof TempestSDK.kebabCase).toBe('function');
    expect(typeof TempestSDK.memoizeOne).toBe('function');
    expect(typeof TempestSDK.omit).toBe('function');
    expect(typeof TempestSDK.once).toBe('function');
    expect(typeof TempestSDK.percentOf).toBe('function');
    expect(typeof TempestSDK.pick).toBe('function');
    expect(typeof TempestSDK.pluralize).toBe('function');
    expect(typeof TempestSDK.randomId).toBe('function');
    expect(typeof TempestSDK.range).toBe('function');
    expect(typeof TempestSDK.relativeDayLabel).toBe('function');
    expect(typeof TempestSDK.relativeTime).toBe('function');
    expect(typeof TempestSDK.safeAttachmentUrl).toBe('function');
    expect(typeof TempestSDK.safeImageUrl).toBe('function');
    expect(typeof TempestSDK.safeLinkUrl).toBe('function');
    expect(typeof TempestSDK.sleep).toBe('function');
    expect(typeof TempestSDK.slugify).toBe('function');
    expect(typeof TempestSDK.throttle).toBe('function');
    expect(typeof TempestSDK.toCsv).toBe('function');
    expect(typeof TempestSDK.truncate).toBe('function');
    expect(typeof TempestSDK.uniqueBy).toBe('function');
    expect(typeof TempestSDK.validateWithSchema).toBe('function');
    expect(typeof TempestSDK.withTimeout).toBe('function');
    expect(TempestSDK.ABSENT_TEXT).toBe('—');
    expect(typeof TempestSDK.createJsonStorage).toBe('function');
    expect(typeof TempestSDK.createZip).toBe('function');
    expect(typeof TempestSDK.storage.get).toBe('function');
    expect(typeof TempestSDK.writeXlsx).toBe('function');
    expect(typeof TempestSDK.setDevBuild).toBe('function');
    expect(typeof TempestSDK.createI18n).toBe('function');
    expect(typeof TempestSDK.I18nProvider).toBe('function');
    expect(typeof TempestSDK.resolveDeviceLocale).toBe('function');
    expect(typeof TempestSDK.useI18n).toBe('function');
    expect(typeof TempestSDK.useOptionalI18n).toBe('function');
    expect(typeof TempestSDK.useTranslate).toBe('function');
    expect(TempestSDK.TEMPEST_MESSAGES.en['tempest.spinner.label']).toBe('Loading');
    expect(typeof TempestSDK.addBusinessDays).toBe('function');
    expect(typeof TempestSDK.administrativeRegionsByUf).toBe('function');
    expect(typeof TempestSDK.boletoDueDate).toBe('function');
    expect(typeof TempestSDK.BoletoError).toBe('function');
    expect(typeof TempestSDK.boletoKind).toBe('function');
    expect(typeof TempestSDK.chaveNFeCheckDigit).toBe('function');
    expect(typeof TempestSDK.ChaveNFeError).toBe('function');
    expect(typeof TempestSDK.citiesByUf).toBe('function');
    expect(typeof TempestSDK.cityChoices).toBe('function');
    expect(typeof TempestSDK.codigoBarrasToLinhaDigitavel).toBe('function');
    expect(typeof TempestSDK.datasetVintage).toBe('function');
    expect(TempestSDK.DIVERGING_RDBU).toBeDefined();
    expect(typeof TempestSDK.easterSunday).toBe('function');
    expect(typeof TempestSDK.fatorVencimento).toBe('function');
    expect(typeof TempestSDK.formatChaveNFe).toBe('function');
    expect(typeof TempestSDK.formatLinhaDigitavel).toBe('function');
    expect(typeof TempestSDK.getState).toBe('function');
    expect(typeof TempestSDK.holidaysFor).toBe('function');
    expect(typeof TempestSDK.isBusinessDay).toBe('function');
    expect(typeof TempestSDK.isHoliday).toBe('function');
    expect(typeof TempestSDK.isValidCity).toBe('function');
    expect(typeof TempestSDK.isValidUf).toBe('function');
    expect(typeof TempestSDK.linhaDigitavelToCodigoBarras).toBe('function');
    expect(typeof TempestSDK.listStates).toBe('function');
    expect(typeof TempestSDK.mod10Dac).toBe('function');
    expect(typeof TempestSDK.mod11DacArrecadacao).toBe('function');
    expect(typeof TempestSDK.mod11DacCobranca).toBe('function');
    expect(typeof TempestSDK.municipalitiesByUf).toBe('function');
    expect(typeof TempestSDK.nextBusinessDay).toBe('function');
    expect(typeof TempestSDK.normalizePixKey).toBe('function');
    expect(typeof TempestSDK.normalizeUf).toBe('function');
    expect(typeof TempestSDK.openWhatsApp).toBe('function');
    expect(typeof TempestSDK.parseChaveNFe).toBe('function');
    expect(typeof TempestSDK.parseCodigoBarras).toBe('function');
    expect(typeof TempestSDK.parseLinhaDigitavel).toBe('function');
    expect(typeof TempestSDK.parsePixPayload).toBe('function');
    expect(typeof TempestSDK.pendingGeometryIds).toBe('function');
    expect(typeof TempestSDK.pixCrc16).toBe('function');
    expect(typeof TempestSDK.PixError).toBe('function');
    expect(typeof TempestSDK.pixKeyType).toBe('function');
    expect(typeof TempestSDK.pixPayload).toBe('function');
    expect(typeof TempestSDK.quantizeScale).toBe('function');
    expect(TempestSDK.REGION_COLORS).toBeDefined();
    expect(typeof TempestSDK.regionLegendItems).toBe('function');
    expect(typeof TempestSDK.resolveMunicipality).toBe('function');
    expect(TempestSDK.SEQUENTIAL_BLUES).toBeDefined();
    expect(TempestSDK.SEQUENTIAL_GREENS).toBeDefined();
    expect(TempestSDK.SEQUENTIAL_VIRIDIS).toBeDefined();
    expect(typeof TempestSDK.sequentialScale).toBe('function');
    expect(typeof TempestSDK.statesByRegion).toBe('function');
    expect(typeof TempestSDK.thresholdScale).toBe('function');
    expect(typeof TempestSDK.toWhatsAppNumber).toBe('function');
    expect(typeof TempestSDK.ufChoices).toBe('function');
    expect(typeof TempestSDK.validateBoleto).toBe('function');
    expect(typeof TempestSDK.validateChaveNFe).toBe('function');
    expect(typeof TempestSDK.whatsAppShareUrl).toBe('function');
    expect(typeof TempestSDK.whatsAppUrl).toBe('function');
    expect(typeof TempestSDK.geocodeMunicipality).toBe('function');
    expect(typeof TempestSDK.loadBrUfGeoJson).toBe('function');
    expect(typeof TempestSDK.loadStateMunicipalities).toBe('function');
    expect(typeof TempestSDK.municipalityCentroid).toBe('function');
    expect(typeof TempestSDK.municipalitySeat).toBe('function');
    expect(typeof TempestSDK.nearestMunicipality).toBe('function');
    expect(typeof TempestSDK.reverseGeocode).toBe('function');
    expect(typeof TempestSDK.searchMunicipalities).toBe('function');
    expect(typeof TempestSDK.stateCentroid).toBe('function');
    expect(typeof TempestSDK.formatCEP).toBe('function');
    expect(typeof TempestSDK.formatCNPJ).toBe('function');
    expect(typeof TempestSDK.unmask).toBe('function');
    expect(typeof TempestSDK.validateCNPJ).toBe('function');
    expect(typeof TempestSDK.validateCPF).toBe('function');
    expect(typeof TempestSDK.buildApiUrl).toBe('function');
    expect(typeof TempestSDK.createApiClient).toBe('function');
    expect(typeof TempestSDK.describeApiError).toBe('function');
    expect(typeof TempestSDK.generateIdempotencyKey).toBe('function');
    expect(typeof TempestSDK.isAbortLikeError).toBe('function');
    expect(typeof TempestSDK.isApiError).toBe('function');
    expect(typeof TempestSDK.isRetriableStatus).toBe('function');
    expect(typeof TempestSDK.parseResponse).toBe('function');
    expect(typeof TempestSDK.retry).toBe('function');
    expect(typeof TempestSDK.SessionSupersededError).toBe('function');
    expect(typeof TempestSDK.TempestApiError).toBe('function');
    expect(typeof TempestSDK.useDescribeApiError).toBe('function');
    expect(typeof TempestSDK.usePoll).toBe('function');
    expect(TempestSDK.DEFAULT_API_ERROR_STRINGS).toBeDefined();
    expect(typeof TempestSDK.createLocalUploadStorage).toBe('function');
    expect(typeof TempestSDK.createResumableUpload).toBe('function');
    expect(typeof TempestSDK.csrfHeaders).toBe('function');
    expect(TempestSDK.DEFAULT_CHUNK_SIZE).toBe(5 * 1024 * 1024);
    expect(TempestSDK.DEFAULT_CSRF_COOKIE_NAME).toBe('csrf_token');
    expect(TempestSDK.DEFAULT_CSRF_HEADER_NAME).toBe('X-CSRF-Token');
    expect(typeof TempestSDK.isTrustedCredentialTarget).toBe('function');
    expect(typeof TempestSDK.ResumableUploadSupersededError).toBe('function');
    expect(typeof TempestSDK.uploadFingerprint).toBe('function');
    expect(typeof TempestSDK.uploadPresignedPost).toBe('function');
    expect(typeof TempestSDK.uploadWithProgress).toBe('function');
    expect(typeof TempestSDK.Form).toBe('function');
    expect(typeof TempestSDK.FormActions).toBe('function');
    expect(typeof TempestSDK.FormRow).toBe('function');
    expect(typeof TempestSDK.FormSection).toBe('function');
    expect(typeof TempestSDK.applyApiFieldErrors).toBe('function');
    expect(typeof TempestSDK.CEPInput).toBe('function');
    expect(typeof TempestSDK.centsFromDigits).toBe('function');
    expect(typeof TempestSDK.CNPJInput).toBe('function');
    expect(typeof TempestSDK.Controller).toBe('function');
    expect(typeof TempestSDK.CPFInput).toBe('function');
    expect(typeof TempestSDK.createFormControl).toBe('function');
    expect(typeof TempestSDK.FormField).toBe('function');
    expect(typeof TempestSDK.FormProvider).toBe('function');
    expect(typeof TempestSDK.MoneyInput).toBe('function');
    expect(typeof TempestSDK.PhoneInput).toBe('function');
    expect(typeof TempestSDK.useController).toBe('function');
    expect(typeof TempestSDK.useFieldArray).toBe('function');
    expect(typeof TempestSDK.useForm).toBe('function');
    expect(typeof TempestSDK.useFormContext).toBe('function');
    expect(typeof TempestSDK.useFormState).toBe('function');
    expect(typeof TempestSDK.useMoneyMask).toBe('function');
    expect(typeof TempestSDK.useViaCEP).toBe('function');
    expect(typeof TempestSDK.useWatch).toBe('function');
    expect(typeof TempestSDK.useZodForm).toBe('function');
    expect(typeof TempestSDK.validateForm).toBe('function');
    expect(typeof TempestSDK.zodResolver).toBe('function');
    expect(TempestSDK.VIACEP_MESSAGES).toBeDefined();
    expect(typeof TempestSDK.createQueryClient).toBe('function');
    expect(typeof TempestSDK.createQueryKeys).toBe('function');
    expect(typeof TempestSDK.emptyOffsetPage).toBe('function');
    expect(typeof TempestSDK.hashKey).toBe('function');
    expect(typeof TempestSDK.isCursorPage).toBe('function');
    expect(typeof TempestSDK.isOffsetPage).toBe('function');
    expect(typeof TempestSDK.keepPreviousData).toBe('function');
    expect(typeof TempestSDK.matchesKey).toBe('function');
    expect(typeof TempestSDK.QueryClient).toBe('function');
    expect(typeof TempestSDK.QueryClientProvider).toBe('function');
    expect(typeof TempestSDK.QueryProvider).toBe('function');
    expect(typeof TempestSDK.removeById).toBe('function');
    expect(typeof TempestSDK.shouldRetryQuery).toBe('function');
    expect(typeof TempestSDK.upsertById).toBe('function');
    expect(typeof TempestSDK.useCursorQuery).toBe('function');
    expect(typeof TempestSDK.useMutation).toBe('function');
    expect(typeof TempestSDK.usePaginatedQuery).toBe('function');
    expect(typeof TempestSDK.useQuery).toBe('function');
    expect(typeof TempestSDK.useQueryClient).toBe('function');
    expect(TempestSDK.CACHE_TIME).toBeDefined();
    expect(TempestSDK.REFETCH_TIME).toBeDefined();
    expect(TempestSDK.STALE_TIME).toBeDefined();
    expect(typeof TempestSDK.createDataProvider).toBe('function');
    expect(typeof TempestSDK.encodeIdSegment).toBe('function');
    expect(typeof TempestSDK.listQueryKey).toBe('function');
    expect(typeof TempestSDK.oneQueryKey).toBe('function');
    expect(typeof TempestSDK.TempestDataProvider).toBe('function');
    expect(typeof TempestSDK.useCreate).toBe('function');
    expect(typeof TempestSDK.useDataProvider).toBe('function');
    expect(typeof TempestSDK.useDelete).toBe('function');
    expect(typeof TempestSDK.useDeleteMany).toBe('function');
    expect(typeof TempestSDK.useList).toBe('function');
    expect(typeof TempestSDK.useOne).toBe('function');
    expect(typeof TempestSDK.useUpdate).toBe('function');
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
    expect(typeof Entry_hooks.IdleActivityBoundary).toBe('function');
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

  it('exports navigation shells and logic helpers', () => {
    expect(typeof TempestSDK.ConditionalWrapper).toBe('function');
    expect(typeof TempestSDK.For).toBe('function');
    expect(typeof TempestSDK.Show).toBe('function');
    expect(typeof TempestSDK.Hide).toBe('function');
    expect(typeof TempestSDK.Container).toBe('function');
    expect(typeof TempestSDK.Stack).toBe('function');
    expect(typeof TempestSDK.Grid).toBe('function');
    expect(typeof TempestSDK.AppBar).toBe('function');
    expect(typeof TempestSDK.AppShell).toBe('function');
    expect(typeof TempestSDK.Page).toBe('function');
    expect(typeof TempestSDK.SafeArea).toBe('function');
    expect(typeof TempestSDK.NavigationRail).toBe('function');
    expect(typeof TempestSDK.Sidebar).toBe('function');
    expect(typeof TempestSDK.activeNavKey).toBe('function');
    expect(typeof TempestSDK.Tabs).toBe('function');
    expect(typeof TempestSDK.Reveal).toBe('function');
  });

  it('exports Media & Capture components', () => {
    expect(typeof TempestSDK.AudioPlayer).toBe('function');
    expect(typeof TempestSDK.AudioRecorder).toBe('function');
    expect(typeof TempestSDK.VideoPlayer).toBe('function');
    expect(typeof TempestSDK.BarcodeScanner).toBe('function');
    expect(typeof TempestSDK.FileUpload).toBe('function');
    expect(typeof TempestSDK.createUploadFormData).toBe('function');
    expect(typeof TempestSDK.ShareButton).toBe('function');
    expect(typeof TempestSDK.ShareActions).toBe('function');
    expect(typeof TempestSDK.SignaturePad).toBe('function');
    expect(typeof TempestSDK.ImageCropper).toBe('function');
    expect(TempestSDK.DEFAULT_PLAYBACK_RATES).toEqual([0.5, 0.75, 1, 1.25, 1.5, 2]);
  });

  it('exports Data Visualization components and charts', () => {
    expect(typeof TempestSDK.AreaChart).toBe('function');
    expect(typeof TempestSDK.BarChart).toBe('function');
    expect(typeof TempestSDK.LineChart).toBe('function');
    expect(typeof TempestSDK.PieChart).toBe('function');
    expect(Array.isArray(TempestSDK.DEFAULT_CHART_COLORS)).toBe(true);
    expect(typeof TempestSDK.useChartColors).toBe('function');
    expect(typeof TempestSDK.useChartChrome).toBe('function');
    expect(typeof TempestSDK.BarList).toBe('function');
    expect(typeof TempestSDK.buildBarListRows).toBe('function');
    expect(typeof TempestSDK.Sparkline).toBe('function');
    expect(typeof TempestSDK.QRCode).toBe('function');
    expect(typeof TempestSDK.encodeQR).toBe('function');
    expect(typeof TempestSDK.matrixToPath).toBe('function');
    expect(typeof TempestSDK.QRCapacityError).toBe('function');
    expect(typeof TempestSDK.CopyButton).toBe('function');
    expect(typeof TempestSDK.CodeBlock).toBe('function');
    expect(typeof TempestSDK.Markdown).toBe('function');
    expect(typeof TempestSDK.Kanban).toBe('function');
    expect(typeof TempestSDK.applyKanbanMove).toBe('function');
    expect(typeof TempestSDK.Scheduler).toBe('function');
  });

  it('keeps the iOS-only entry (@/sdk/ios) out of the root', () => {
    expect('GlassSurface' in TempestSDK).toBe(false);
    expect('SFSymbol' in TempestSDK).toBe(false);
    expect('triggerHaptic' in TempestSDK).toBe(false);
  });
});
