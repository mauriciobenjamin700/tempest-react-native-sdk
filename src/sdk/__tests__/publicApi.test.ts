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

  it('exports the geo module and usePositionTracker', () => {
    expect(typeof TempestSDK.bearingDeg).toBe('function');
    expect(typeof TempestSDK.boundingBox).toBe('function');
    expect(typeof TempestSDK.boundsCenter).toBe('function');
    expect(typeof TempestSDK.clampLatitude).toBe('function');
    expect(typeof TempestSDK.createOSRMBackend).toBe('function');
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
    expect(typeof TempestSDK.normalizeBarcode).toBe('function');
    expect(typeof TempestSDK.toExpoBarcodeTypes).toBe('function');
    expect(typeof TempestSDK.useTorch).toBe('function');
  });
});
