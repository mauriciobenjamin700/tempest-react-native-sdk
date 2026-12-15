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
