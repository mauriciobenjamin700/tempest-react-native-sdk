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

  it('exports the Services Core modules', () => {
    expect(typeof TempestSDK.createLogger).toBe('function');
    expect(typeof TempestSDK.consoleSink).toBe('function');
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
});
