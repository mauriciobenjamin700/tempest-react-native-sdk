# Referência dos subpaths

> Página gerada por `npm run docs:reference` (`scripts/gen-subpath-reference.mjs`) a partir de
> `packages/tempest-react-native-sdk/src/sdk/*.ts`. Não edite à mão.

Cada seção é um ponto de entrada do pacote. Importe só do subpath que você usa: o Metro empacota apenas o que é importado.

## Visão geral

| Subpath | Para quê | Exports |
| --- | --- | ---: |
| [`tempest-react-native-sdk`](#tempest-react-native-sdk) | Núcleo: tema, tokens, `TempestProvider`, `AppProviders`, preferências do usuário e storage. | 77 |
| [`tempest-react-native-sdk/access`](#tempest-react-native-sdkaccess) | Controle de acesso por papel e permissão (`Can`, `useCan`). | 14 |
| [`tempest-react-native-sdk/android`](#tempest-react-native-sdkandroid) | APIs só do Android: controles Jetpack Compose, Material You, back handler, toast nativo. | 32 |
| [`tempest-react-native-sdk/animated`](#tempest-react-native-sdkanimated) | Componentes animados com Reanimated (`BottomSheet`, `Reveal`). | 6 |
| [`tempest-react-native-sdk/audio`](#tempest-react-native-sdkaudio) | Reprodução e gravação de áudio sobre o `expo-audio`. | 24 |
| [`tempest-react-native-sdk/auth`](#tempest-react-native-sdkauth) | Sessão, JWT, fila de refresh, storage seguro e `AuthGuard`. | 30 |
| [`tempest-react-native-sdk/br`](#tempest-react-native-sdkbr) | Utilitários brasileiros: Pix, boleto, chave NF-e, feriados, UFs e municípios. | 105 |
| [`tempest-react-native-sdk/camera`](#tempest-react-native-sdkcamera) | Câmera embutida, leitor de código de barras e adapters de captura. | 33 |
| [`tempest-react-native-sdk/capture`](#tempest-react-native-sdkcapture) | Normalização de formatos de código de barras entre web e `expo-camera`. | 14 |
| [`tempest-react-native-sdk/charts`](#tempest-react-native-sdkcharts) | Gráficos SVG (linha, área, barra, pizza) que seguem o tema. | 25 |
| [`tempest-react-native-sdk/data`](#tempest-react-native-sdkdata) | Data provider estilo CRUD em cima do query client (`useList`, `useOne`...). | 26 |
| [`tempest-react-native-sdk/error-boundary`](#tempest-react-native-sdkerror-boundary) | `ErrorBoundary` e `useErrorHandler`. | 4 |
| [`tempest-react-native-sdk/feature-flags`](#tempest-react-native-sdkfeature-flags) | Feature flags com adapters em memória, GrowthBook e LaunchDarkly. | 15 |
| [`tempest-react-native-sdk/forms`](#tempest-react-native-sdkforms) | Formulários: `useForm`, `FormField`, validação, Zod e inputs com máscara. | 83 |
| [`tempest-react-native-sdk/geo`](#tempest-react-native-sdkgeo) | Geolocalização, cálculo de rotas e mapa de trajetória. | 81 |
| [`tempest-react-native-sdk/hooks`](#tempest-react-native-sdkhooks) | Hooks utilitários e de recursos nativos (câmera, rede, clipboard, notificações...). | 119 |
| [`tempest-react-native-sdk/http`](#tempest-react-native-sdkhttp) | Cliente HTTP tipado, erros, retry, uploads e uploads retomáveis. | 51 |
| [`tempest-react-native-sdk/i18n`](#tempest-react-native-sdki18n) | Internacionalização: `I18nProvider`, `useTranslate`, locale do aparelho. | 20 |
| [`tempest-react-native-sdk/icons`](#tempest-react-native-sdkicons) | Registro de ícones sob demanda e mapeamento de Material Symbols. | 29 |
| [`tempest-react-native-sdk/imaging`](#tempest-react-native-sdkimaging) | Redimensionar, recortar, girar e comprimir imagens. | 41 |
| [`tempest-react-native-sdk/ios`](#tempest-react-native-sdkios) | APIs só do iOS: controles SwiftUI, sheet nativo com detents, Liquid Glass, SF Symbols, haptics. | 30 |
| [`tempest-react-native-sdk/layouts`](#tempest-react-native-sdklayouts) | Layouts de app: `AppTabs`, `ScreenLayout`, `KeyboardAwareScreen`, `BootScreen`. | 9 |
| [`tempest-react-native-sdk/logger`](#tempest-react-native-sdklogger) | Logger estruturado com sinks. | 30 |
| [`tempest-react-native-sdk/media`](#tempest-react-native-sdkmedia) | — | 28 |
| [`tempest-react-native-sdk/oauth`](#tempest-react-native-sdkoauth) | Callback de OAuth (leitura e troca de código). | 21 |
| [`tempest-react-native-sdk/offline`](#tempest-react-native-sdkoffline) | Sincronização offline e monitoramento de rede. | 31 |
| [`tempest-react-native-sdk/payments`](#tempest-react-native-sdkpayments) | Helpers de pagamento (status de cartão, contagem do Pix). | 14 |
| [`tempest-react-native-sdk/perf`](#tempest-react-native-sdkperf) | Monitor de performance e perfil do aparelho. | 26 |
| [`tempest-react-native-sdk/push`](#tempest-react-native-sdkpush) | Notificações push com Expo. | 27 |
| [`tempest-react-native-sdk/query`](#tempest-react-native-sdkquery) | Query client próprio: `useQuery`, `useMutation`, paginação, chaves. | 56 |
| [`tempest-react-native-sdk/router`](#tempest-react-native-sdkrouter) | Helpers do Expo Router: `RouteGuard`, `useReturnTo`, `useUrlState`. | 11 |
| [`tempest-react-native-sdk/screens`](#tempest-react-native-sdkscreens) | Telas prontas: onboarding, home, configurações, perfil. | 60 |
| [`tempest-react-native-sdk/share`](#tempest-react-native-sdkshare) | Compartilhamento nativo e área de transferência. | 15 |
| [`tempest-react-native-sdk/speech`](#tempest-react-native-sdkspeech) | Síntese de voz (text-to-speech). | 12 |
| [`tempest-react-native-sdk/sse`](#tempest-react-native-sdksse) | Server-Sent Events com reconexão. | 15 |
| [`tempest-react-native-sdk/store`](#tempest-react-native-sdkstore) | Store reativo mínimo com seletores. | 10 |
| [`tempest-react-native-sdk/tabular`](#tempest-react-native-sdktabular) | Inferência de modelos tabulares compactos. | 49 |
| [`tempest-react-native-sdk/telemetry`](#tempest-react-native-sdktelemetry) | Telemetria e relatório de erros (PostHog, Sentry, console). | 29 |
| [`tempest-react-native-sdk/testing`](#tempest-react-native-sdktesting) | Helpers de teste: render com providers e handlers de mock. | 9 |
| [`tempest-react-native-sdk/ui`](#tempest-react-native-sdkui) | O design system: todos os componentes visuais e o `useToast`. | 507 |
| [`tempest-react-native-sdk/utils`](#tempest-react-native-sdkutils) | Utilitários gerais: strings, números, datas, máscaras, `HttpClient`. | 92 |
| [`tempest-react-native-sdk/vision`](#tempest-react-native-sdkvision) | Pós-processamento de visão computacional (YOLO, NMS, labels). | 131 |
| [`tempest-react-native-sdk/webrtc`](#tempest-react-native-sdkwebrtc) | Ajustes e métricas de WebRTC (bitrate, Opus, qualidade do link). | 81 |
| [`tempest-react-native-sdk/ws`](#tempest-react-native-sdkws) | WebSocket com heartbeat e reconexão. | 14 |

## `tempest-react-native-sdk`

Núcleo: tema, tokens, `TempestProvider`, `AppProviders`, preferências do usuário e storage.

**Importação:** `import { ... } from 'tempest-react-native-sdk';`

**Peers opcionais necessários:** `expo-navigation-bar`, `expo-network`, `expo-system-ui`

**Componentes e classes** (18): `AppProviders`, `Breakpoints`, `FocusRing`, `Fonts`, `MissingProviderError`, `Motion`, `Palette`, `Radius`, `Shadows`, `SpaceScale`, `Spacing`, `TempestProvider`, `ThemeModeContext`, `ThemeScope`, `TypographyScale`, `UserPreferencesContext`, `UserPreferencesProvider`, `ZIndex`

**Hooks** (5): `useColorScheme`, `useStyles`, `useTheme`, `useThemeMode`, `useUserPreferences`

**Funções** (20): `contrastRatio`, `createColorScale`, `createExpoStorage`, `createMemoryStorage`, `createNavigationTheme`, `createStorageKey`, `createTheme`, `darkTheme`, `getThemePreset`, `hexToOklch`, `hexToRgb`, `hexToRgbaString`, `lightTheme`, `oklchToHex`, `readableForeground`, `relativeLuminance`, `rgbToHex`, `themeContrast`, `themePresets`, `themes`

**Constantes** (4): `DEFAULT_USER_PROFILE`, `RADIUS_PRESETS`, `STORAGE_KEYS`, `THEME_STATUSES`

**Tipos** (30): `AppProvidersProps`, `AppProvidersThemeOptions`, `AppTheme`, `ColorScaleOptions`, `CreateThemeOptions`, `GeneratedTheme`, `NavigationTheme`, `Oklch`, `ResolvedTheme`, `ScaleStep`, `StorageAdapter`, `StorageKey`, `TempestColorTokens`, `TempestProviderProps`, `ThemeColor`, `ThemeColors`, `ThemeContextValue`, `ThemeMode`, `ThemeOverrides`, `ThemePreference`, `ThemePresetName`, `ThemeRadius`, `ThemeRadiusPreset`, `ThemeRadiusStep`, `ThemeScopeProps`, `ThemeSpacing`, `ThemeStatus`, `UserPreferencesContextValue`, `UserPreferencesProviderProps`, `UserProfile`

## `tempest-react-native-sdk/access`

Controle de acesso por papel e permissão (`Can`, `useCan`).

**Importação:** `import { ... } from 'tempest-react-native-sdk/access';`

**Peers opcionais necessários:** nenhum além dos obrigatórios.

**Componentes e classes** (2): `AccessControlProvider`, `Can`

**Hooks** (2): `useAccessControl`, `useCan`

**Funções** (2): `createRoleAccessControl`, `permissionsFromToken`

**Tipos** (8): `AccessControl`, `AccessControlProviderProps`, `CanParams`, `CanProps`, `CanResult`, `PermissionsFromTokenOptions`, `RoleAccessControlConfig`, `UseCanResult`

## `tempest-react-native-sdk/android`

APIs só do Android: controles Jetpack Compose, Material You, back handler, toast nativo.

**Importação:** `import { ... } from 'tempest-react-native-sdk/android';`

**Peers opcionais necessários:** `@expo/ui`

**Componentes e classes** (5): `MaterialChipGroup`, `MaterialDatePicker`, `MaterialFloatingActionButton`, `MaterialSnackbarProvider`, `MissingProviderError`

**Hooks** (5): `useAndroidBackHandler`, `useAndroidDoubleBackToExit`, `useMaterialSnackbar`, `useMaterialYouColors`, `useMaterialYouThemeOverrides`

**Funções** (3): `assertAndroidPlatform`, `materialColorsToThemeOverrides`, `showAndroidToast`

**Tipos** (19): `AndroidToastDuration`, `MaterialChipGroupProps`, `MaterialChipGroupType`, `MaterialChipOption`, `MaterialDatePickerMode`, `MaterialDatePickerProps`, `MaterialFloatingActionButtonPosition`, `MaterialFloatingActionButtonProps`, `MaterialFloatingActionButtonSize`, `MaterialFloatingActionButtonVariant`, `MaterialSnackbarApi`, `MaterialSnackbarOptions`, `MaterialSnackbarProviderProps`, `MaterialSnackbarResult`, `MaterialYouColorsOptions`, `MaterialYouColorsResult`, `MaterialYouThemeOverrides`, `UseAndroidBackHandlerOptions`, `UseAndroidDoubleBackToExitOptions`

## `tempest-react-native-sdk/animated`

Componentes animados com Reanimated (`BottomSheet`, `Reveal`).

**Importação:** `import { ... } from 'tempest-react-native-sdk/animated';`

**Peers opcionais necessários:** `react-native-reanimated`, `react-native-worklets`

**Componentes e classes** (2): `BottomSheet`, `Reveal`

**Tipos** (4): `BottomSheetProps`, `RevealProps`, `RevealState`, `RevealVariant`

## `tempest-react-native-sdk/audio`

Reprodução e gravação de áudio sobre o `expo-audio`.

**Importação:** `import { ... } from 'tempest-react-native-sdk/audio';`

**Peers opcionais necessários:** `expo-audio`

**Hooks** (3): `useAudio`, `useAudioRecorder`, `useMicrophone`

**Funções** (7): `createAudioPlayer`, `formatDuration`, `isMediaCaptureSupported`, `meteringToLevel`, `playAudio`, `requestMicrophoneAccess`, `stopAudio`

**Tipos** (14): `AudioPlayerHandle`, `AudioRecorderStatus`, `AudioRecording`, `MediaAccessError`, `MediaAccessErrorKind`, `MicrophoneStatus`, `MicrophoneStream`, `PlayAudioOptions`, `RequestMicrophoneAccessOptions`, `UseAudioRecorderOptions`, `UseAudioRecorderResult`, `UseAudioResult`, `UseMicrophoneOptions`, `UseMicrophoneResult`

## `tempest-react-native-sdk/auth`

Sessão, JWT, fila de refresh, storage seguro e `AuthGuard`.

**Importação:** `import { ... } from 'tempest-react-native-sdk/auth';`

**Peers opcionais necessários:** `expo-crypto`, `expo-secure-store`

**Componentes e classes** (3): `AuthGuard`, `InvalidAuthResponseError`, `SessionSupersededError`

**Funções** (10): `createAuthStore`, `createRefreshQueue`, `createSecureStorage`, `createTempestAuth`, `decodeJWT`, `defaultParseTokens`, `isJWTExpired`, `lazyWithRetry`, `toSecureStoreKey`, `withSession`

**Tipos** (17): `AuthGuardProps`, `AuthState`, `AuthStoreHook`, `AuthStorePersistApi`, `CreateAuthStoreOptions`, `CreateRefreshQueueOptions`, `CreateTempestAuthOptions`, `DecodedJWT`, `LazyWithRetryOptions`, `PreloadableLazy`, `RefreshQueueContext`, `SecureStorageOptions`, `SessionScope`, `TempestAuth`, `TempestSessionEnd`, `TempestSessionInput`, `TempestTokenResponse`

## `tempest-react-native-sdk/br`

Utilitários brasileiros: Pix, boleto, chave NF-e, feriados, UFs e municípios.

**Importação:** `import { ... } from 'tempest-react-native-sdk/br';`

**Peers opcionais necessários:** nenhum além dos obrigatórios.

**Componentes e classes** (3): `BoletoError`, `ChaveNFeError`, `PixError`

**Funções** (58): `addBusinessDays`, `administrativeRegionsByUf`, `boletoDueDate`, `boletoKind`, `chaveNFeCheckDigit`, `citiesByUf`, `cityChoices`, `codigoBarrasToLinhaDigitavel`, `datasetVintage`, `easterSunday`, `fatorVencimento`, `formatChaveNFe`, `formatLinhaDigitavel`, `geocodeMunicipality`, `getState`, `holidaysFor`, `isBusinessDay`, `isHoliday`, `isValidCity`, `isValidUf`, `linhaDigitavelToCodigoBarras`, `listStates`, `loadBrUfGeoJson`, `loadStateMunicipalities`, `mod10Dac`, `mod11DacArrecadacao`, `mod11DacCobranca`, `municipalitiesByUf`, `municipalityCentroid`, `municipalitySeat`, `nearestMunicipality`, `nextBusinessDay`, `normalizePixKey`, `normalizeUf`, `openWhatsApp`, `parseChaveNFe`, `parseCodigoBarras`, `parseLinhaDigitavel`, `parsePixPayload`, `pendingGeometryIds`, `pixCrc16`, `pixKeyType`, `pixPayload`, `quantizeScale`, `regionLegendItems`, `resolveMunicipality`, `reverseGeocode`, `searchMunicipalities`, `sequentialScale`, `stateCentroid`, `statesByRegion`, `thresholdScale`, `toWhatsAppNumber`, `ufChoices`, `validateBoleto`, `validateChaveNFe`, `whatsAppShareUrl`, `whatsAppUrl`

**Constantes** (5): `DIVERGING_RDBU`, `REGION_COLORS`, `SEQUENTIAL_BLUES`, `SEQUENTIAL_GREENS`, `SEQUENTIAL_VIRIDIS`

**Tipos** (39): `Boleto`, `BoletoArrecadacao`, `BoletoBanco`, `BoletoEpoch`, `BoletoKind`, `BoletoOptions`, `BrRegion`, `BrUfFeature`, `BrUfFeatureCollection`, `BrUfGeometry`, `BrazilAdministrativeRegion`, `BrazilMunicipality`, `BrazilState`, `BusinessDayOptions`, `ChaveNFe`, `Choice`, `ColorScale`, `DateInput`, `Holiday`, `HolidayKind`, `LegendItem`, `MunicipalityCentroid`, `MunicipalityFeature`, `MunicipalityPoint`, `MunicipalityPointKind`, `MunicipalityPointOptions`, `NearestMunicipality`, `NormalizedPixKey`, `ParsePixOptions`, `PixData`, `PixDynamicInput`, `PixField`, `PixInput`, `PixKeyType`, `PixStaticInput`, `ReverseGeocodeResult`, `Ring`, `StateMunicipalities`, `UF`

## `tempest-react-native-sdk/camera`

Câmera embutida, leitor de código de barras e adapters de captura.

**Importação:** `import { ... } from 'tempest-react-native-sdk/camera';`

**Peers opcionais necessários:** `expo-camera`

**Componentes e classes** (3): `BarcodeScanner`, `CameraCaptureError`, `CameraPreview`

**Hooks** (1): `useMediaPermission`

**Funções** (4): `createExpoImagePickerAdapter`, `createMockCameraAdapter`, `estimateSceneLight`, `mapExpoPermissionStatus`

**Constantes** (1): `DEFAULT_LOW_LIGHT_LUX`

**Tipos** (24): `BarcodeScannerLabels`, `BarcodeScannerProps`, `CameraAdapter`, `CameraBarcodeBounds`, `CameraBarcodePoint`, `CameraBarcodeResult`, `CameraCaptureErrorCode`, `CameraCaptureOptions`, `CameraFlashMode`, `CameraLightMeterOptions`, `CameraLightReading`, `CameraLightSource`, `CameraPermissionStatus`, `CameraPicture`, `CameraPreviewHandle`, `CameraPreviewLabels`, `CameraPreviewProps`, `CameraTakePictureOptions`, `CapturedMedia`, `EstimateSceneLightOptions`, `MediaPermissionName`, `MediaPermissionState`, `MockCameraAdapterConfig`, `UseMediaPermissionResult`

## `tempest-react-native-sdk/capture`

Normalização de formatos de código de barras entre web e `expo-camera`.

**Importação:** `import { ... } from 'tempest-react-native-sdk/capture';`

**Peers opcionais necessários:** nenhum além dos obrigatórios.

**Componentes e classes** (1): `LowLuminanceError`

**Funções** (4): `computeImageLuminance`, `isLuminanceAcceptable`, `normalizeBarcode`, `toExpoBarcodeTypes`

**Constantes** (3): `ALL_BARCODE_FORMATS`, `DEFAULT_BARCODE_FORMATS`, `LUMINANCE_SAMPLE_MAX_EDGE`

**Tipos** (6): `BarcodeBox`, `BarcodeFormat`, `BarcodePoint`, `BarcodeScanResult`, `DetectedBarcodeLike`, `LuminanceSource`

## `tempest-react-native-sdk/charts`

Gráficos SVG (linha, área, barra, pizza) que seguem o tema.

**Importação:** `import { ... } from 'tempest-react-native-sdk/charts';`

**Peers opcionais necessários:** nenhum além dos obrigatórios.

**Componentes e classes** (5): `AreaChart`, `BarChart`, `LineChart`, `PieChart`, `RadarChart`

**Hooks** (2): `useChartChrome`, `useChartColors`

**Funções** (3): `divergingScale`, `scaleSteps`, `sequentialScale`

**Constantes** (6): `DEFAULT_CHART_COLORS`, `DIVERGING_SCALE_PALETTES`, `DIVERGING_STEP_COUNT`, `ORDINAL_START_STEP`, `SEQUENTIAL_SCALE_PALETTES`, `SEQUENTIAL_STEP_COUNT`

**Tipos** (9): `CartesianAxisChartProps`, `CartesianChartProps`, `ChartChrome`, `ChartColorToken`, `ChartData`, `DivergingScaleOptions`, `PieChartProps`, `SequentialScaleOptions`, `ValueAxisProps`

## `tempest-react-native-sdk/data`

Data provider estilo CRUD em cima do query client (`useList`, `useOne`...).

**Importação:** `import { ... } from 'tempest-react-native-sdk/data';`

**Peers opcionais necessários:** `expo-network`

**Componentes e classes** (2): `MissingProviderError`, `TempestDataProvider`

**Hooks** (7): `useCreate`, `useDataProvider`, `useDelete`, `useDeleteMany`, `useList`, `useOne`, `useUpdate`

**Funções** (4): `createDataProvider`, `encodeIdSegment`, `listQueryKey`, `oneQueryKey`

**Tipos** (13): `DataFilters`, `DataProvider`, `DataProviderOptions`, `DeleteManyResult`, `GetListParams`, `TempestDataProviderProps`, `UpdateVariables`, `UseCreateOptions`, `UseDeleteManyOptions`, `UseDeleteOptions`, `UseListOptions`, `UseOneOptions`, `UseUpdateOptions`

## `tempest-react-native-sdk/error-boundary`

`ErrorBoundary` e `useErrorHandler`.

**Importação:** `import { ... } from 'tempest-react-native-sdk/error-boundary';`

**Peers opcionais necessários:** nenhum além dos obrigatórios.

**Componentes e classes** (1): `ErrorBoundary`

**Hooks** (1): `useErrorHandler`

**Tipos** (2): `ErrorBoundaryProps`, `ErrorBoundaryRenderProps`

## `tempest-react-native-sdk/feature-flags`

Feature flags com adapters em memória, GrowthBook e LaunchDarkly.

**Importação:** `import { ... } from 'tempest-react-native-sdk/feature-flags';`

**Peers opcionais necessários:** nenhum além dos obrigatórios.

**Componentes e classes** (2): `FeatureFlagsProvider`, `MissingProviderError`

**Hooks** (2): `useFeatureFlag`, `useFlagValue`

**Funções** (3): `createGrowthBookFeatureFlagsAdapter`, `createInMemoryFlags`, `createLaunchDarklyFeatureFlagsAdapter`

**Tipos** (8): `CreateGrowthBookFeatureFlagsAdapterOptions`, `CreateLaunchDarklyFeatureFlagsAdapterOptions`, `FeatureFlagsAdapter`, `FeatureFlagsProviderProps`, `FlagValue`, `GrowthBookLike`, `InMemoryFlagsOptions`, `LDClientLike`

## `tempest-react-native-sdk/forms`

Formulários: `useForm`, `FormField`, validação, Zod e inputs com máscara.

**Importação:** `import { ... } from 'tempest-react-native-sdk/forms';`

**Peers opcionais necessários:** nenhum além dos obrigatórios.

**Componentes e classes** (8): `CEPInput`, `CNPJInput`, `CPFInput`, `Controller`, `FormField`, `FormProvider`, `MoneyInput`, `PhoneInput`

**Hooks** (9): `useController`, `useFieldArray`, `useForm`, `useFormContext`, `useFormState`, `useMoneyMask`, `useViaCEP`, `useWatch`, `useZodForm`

**Funções** (12): `applyApiFieldErrors`, `centsFromDigits`, `createFormControl`, `formatCEP`, `formatCNPJ`, `formatCPF`, `formatPhone`, `unmask`, `validateCNPJ`, `validateCPF`, `validateForm`, `zodResolver`

**Constantes** (1): `VIACEP_MESSAGES`

**Tipos** (53): `ApiFieldErrorsTarget`, `ApplyApiFieldErrorsOptions`, `ApplyApiFieldErrorsResult`, `Control`, `ControllerProps`, `ControllerRenderProps`, `FieldArrayWithId`, `FieldError`, `FieldErrors`, `FieldPath`, `FieldRules`, `FieldState`, `FieldValues`, `FormFieldChildProps`, `FormFieldProps`, `FormProviderProps`, `FormState`, `FormatPhoneOptions`, `MaskedFieldProps`, `MoneyInputProps`, `MoneyMaskInputProps`, `MoneyNameFormat`, `MultipleFieldErrors`, `Path`, `Resolver`, `ResolverOptions`, `ResolverResult`, `SchemaInput`, `SchemaOutput`, `SetValueOptions`, `SubmitErrorHandler`, `SubmitHandler`, `UseControllerProps`, `UseControllerReturn`, `UseFieldArrayProps`, `UseFieldArrayReturn`, `UseFormProps`, `UseFormRegister`, `UseFormRegisterReturn`, `UseFormReturn`, `UseFormStateProps`, `UseMoneyMaskOptions`, `UseViaCEPOptions`, `UseViaCEPResult`, `UseWatchProps`, `ValidateFormFailure`, `ValidateFormResult`, `ValidateFormSuccess`, `ValidationMode`, `ViaCEPErrorCode`, `ViaCEPResult`, `ZodLikeIssue`, `ZodLikeSchema`

## `tempest-react-native-sdk/geo`

Geolocalização, cálculo de rotas e mapa de trajetória.

**Importação:** `import { ... } from 'tempest-react-native-sdk/geo';`

**Peers opcionais necessários:** `expo-location`

**Componentes e classes** (4): `LiveRouteMap`, `LiveRouteMapLegend`, `RoutingError`, `TrajectoryMap`

**Hooks** (2): `useGeolocation`, `usePositionTracker`

**Funções** (21): `bearingDeg`, `boundingBox`, `boundsCenter`, `clampLatitude`, `createOSRMBackend`, `createPositionTracker`, `createRoadGraph`, `createRoadMatcher`, `estimateTravel`, `expandBounds`, `fitProjection`, `haversineKm`, `isCoordinate`, `isValidLatitude`, `isValidLongitude`, `matchToRoads`, `normalizeLongitude`, `pathLengthKm`, `projectMercator`, `toRadians`, `unprojectMercator`

**Constantes** (9): `DEFAULT_CAR_SPEED_KMH`, `DEFAULT_CIRCUITY_FACTOR`, `DEFAULT_MODE_DURATION_FACTORS`, `EARTH_RADIUS_KM`, `POSITION_PERMISSION_DENIED`, `POSITION_TIMEOUT`, `POSITION_UNAVAILABLE`, `ROAD_MATCHER_DEFAULT_LAG`, `ROAD_MATCH_DEFAULTS`

**Tipos** (45): `CommittedMatch`, `Coordinate`, `CreatePositionTrackerOptions`, `CreateRoadGraphInput`, `CreateRoadMatcherOptions`, `EstimateTravelOptions`, `FitProjectionOptions`, `FittedProjection`, `GeoBounds`, `GeoMarker`, `GeolocationCoords`, `GeolocationError`, `GeolocationErrorCode`, `GeolocationState`, `LiveRouteLegendItem`, `LiveRouteLegendSymbol`, `LiveRouteMapLegendProps`, `LiveRouteMapProps`, `LiveRouteMarker`, `LiveRouteMarkerKind`, `LiveVehicle`, `MatchToRoadsOptions`, `MatchedFix`, `MatchedRoute`, `MercatorPoint`, `OSRMBackendOptions`, `PixelPoint`, `PositionTracker`, `PositionTrackerError`, `RoadEdge`, `RoadFix`, `RoadGraph`, `RoadMatchResult`, `RoadMatcher`, `RoadMatcherUpdate`, `RoadTraversal`, `RoutingBackend`, `TrackPoint`, `TrackerStatus`, `TrajectoryMapProps`, `TravelEstimate`, `TravelMode`, `UseGeolocationOptions`, `UsePositionTrackerOptions`, `UsePositionTrackerResult`

## `tempest-react-native-sdk/hooks`

Hooks utilitários e de recursos nativos (câmera, rede, clipboard, notificações...).

**Importação:** `import { ... } from 'tempest-react-native-sdk/hooks';`

**Peers opcionais necessários:** `expo`

**Componentes e classes** (3): `CameraContext`, `IdleActivityBoundary`, `MissingProviderError`

**Hooks** (47): `useAIChatStream`, `useAnnounce`, `useAsync`, `useBreakpoint`, `useCamera`, `useClientFilter`, `useCountdown`, `useCounter`, `useDebounce`, `useDeepMemo`, `useDescribeApiError`, `useDisclosure`, `useDocumentVisibility`, `useDraftFilters`, `useEventStream`, `useFeatureFlag`, `useFlagValue`, `useIdle`, `useInterval`, `useIsFirstRender`, `useLatestRef`, `useLinkStats`, `useListState`, `useLocalStorage`, `useLongPress`, `useLongPressHandlers`, `useMap`, `useMediaDevices`, `useMediaQuery`, `useNotificationInbox`, `usePagination`, `usePixCharge`, `usePoll`, `usePrefersReducedMotion`, `usePrevious`, `usePushToTalk`, `useQueue`, `useSet`, `useSortable`, `useStableCallback`, `useThrottle`, `useTicketEventStream`, `useTimeout`, `useToggle`, `useTorch`, `useTypewriter`, `useWindowSize`

**Funções** (6): `announce`, `clearAnnouncer`, `moveItem`, `notifyUserActivity`, `pushToTalkKeyLabel`, `pushToTalkKeys`

**Constantes** (3): `BREAKPOINTS`, `DEFAULT_PUSH_TO_TALK_KEY`, `PUSH_TO_TALK_KEYS`

**Tipos** (60): `AIChatStreamChunk`, `AIChatStreamRequest`, `AIChatStreamSource`, `AnnouncePoliteness`, `AsyncStatus`, `Breakpoint`, `BreakpointHelpers`, `CounterHandlers`, `DisclosureHandlers`, `DocumentVisibility`, `DraftFiltersPatch`, `FilterPredicate`, `IdleActivityBoundaryProps`, `ListStateHandlers`, `LocalStorageOptions`, `LocalStorageResult`, `LongPressHandlers`, `LongPressTouchProps`, `MediaDeviceKindName`, `MediaDeviceOption`, `NotificationItem`, `PushToTalkKey`, `PushToTalkPressHandlers`, `ReorderPayload`, `SortableDropTarget`, `SortableItemProps`, `ToggleHelpers`, `UseAIChatStreamOptions`, `UseAIChatStreamResult`, `UseAsyncResult`, `UseCameraResult`, `UseCountdownOptions`, `UseCounterOptions`, `UseDraftFiltersOptions`, `UseDraftFiltersResult`, `UseEventStreamOptions`, `UseEventStreamResult`, `UseLinkStatsOptions`, `UseLongPressHandlersOptions`, `UseLongPressHandlersResult`, `UseLongPressOptions`, `UseMapResult`, `UseMediaDevicesResult`, `UseNotificationInboxOptions`, `UseNotificationInboxResult`, `UsePaginationResult`, `UsePixChargeOptions`, `UsePixChargeResult`, `UsePollOptions`, `UsePollResult`, `UsePushToTalkOptions`, `UseQueueOptions`, `UseQueueResult`, `UseSetResult`, `UseSortableOptions`, `UseSortableResult`, `UseTicketEventStreamOptions`, `UseTorchResult`, `UseTypewriterResult`, `WindowSize`

## `tempest-react-native-sdk/http`

Cliente HTTP tipado, erros, retry, uploads e uploads retomáveis.

**Importação:** `import { ... } from 'tempest-react-native-sdk/http';`

**Peers opcionais necessários:** `expo-crypto`

**Componentes e classes** (2): `ResumableUploadSupersededError`, `TempestApiError`

**Funções** (16): `buildApiUrl`, `createApiClient`, `createLocalUploadStorage`, `createResumableUpload`, `csrfHeaders`, `describeApiError`, `generateIdempotencyKey`, `isAbortLikeError`, `isApiError`, `isRetriableStatus`, `isTrustedCredentialTarget`, `parseResponse`, `retry`, `uploadFingerprint`, `uploadPresignedPost`, `uploadWithProgress`

**Constantes** (7): `API_ERROR_MESSAGES`, `API_ERROR_OFFLINE_KEY`, `API_ERROR_VALIDATION_KEY`, `DEFAULT_API_ERROR_STRINGS`, `DEFAULT_CHUNK_SIZE`, `DEFAULT_CSRF_COOKIE_NAME`, `DEFAULT_CSRF_HEADER_NAME`

**Tipos** (26): `ApiClient`, `ApiClientConfig`, `ApiClientLogger`, `ApiError`, `ApiErrorStrings`, `BuildApiUrlOptions`, `CsrfHeadersInput`, `CsrfOptions`, `DescribeApiErrorOptions`, `LocalUploadStorage`, `NativeUploadFile`, `PresignedPost`, `RequestAuthContext`, `RequestOptions`, `ResumableUpload`, `ResumableUploadOptions`, `ResumableUploadProgress`, `ResumableUploadRecord`, `ResumableUploadResult`, `ResumableUploadState`, `ResumableUploadStorage`, `RetryOptions`, `UploadKeyValueStore`, `UploadPresignedPostOptions`, `UploadProgressEvent`, `UploadWithProgressOptions`

## `tempest-react-native-sdk/i18n`

Internacionalização: `I18nProvider`, `useTranslate`, locale do aparelho.

**Importação:** `import { ... } from 'tempest-react-native-sdk/i18n';`

**Peers opcionais necessários:** nenhum além dos obrigatórios.

**Componentes e classes** (2): `I18nProvider`, `MissingProviderError`

**Hooks** (3): `useI18n`, `useOptionalI18n`, `useTranslate`

**Funções** (2): `createI18n`, `resolveDeviceLocale`

**Constantes** (2): `DEFAULT_TEMPEST_LOCALE`, `TEMPEST_MESSAGES`

**Tipos** (11): `Catalog`, `CreateI18nOptions`, `I18n`, `I18nContextValue`, `I18nProviderProps`, `InterpolationValues`, `Messages`, `TempestLocale`, `TempestMessageKey`, `TempestTableLocale`, `TranslateOptions`

## `tempest-react-native-sdk/icons`

Registro de ícones sob demanda e mapeamento de Material Symbols.

**Importação:** `import { ... } from 'tempest-react-native-sdk/icons';`

**Peers opcionais necessários:** nenhum além dos obrigatórios.

**Componentes e classes** (1): `IconProvider`

**Hooks** (2): `useIcon`, `useIconContext`

**Funções** (15): `createIconRegistry`, `fromMaterialSymbol`, `iconAliases`, `iconNames`, `iconStatus`, `isIconName`, `loadIcon`, `materialToLucide`, `normalizeIconName`, `peekIcon`, `preloadIcons`, `registerIcons`, `resolveIconAlias`, `subscribeToIconErrors`, `validateIconName`

**Constantes** (3): `BUILT_IN_ICONS`, `DEFAULT_ICON_PICKER_MESSAGE`, `MATERIAL_SYMBOL_FALLBACK`

**Tipos** (8): `BuiltInIconName`, `IconComponent`, `IconComponentProps`, `IconContextValue`, `IconLoadError`, `IconName`, `IconProviderProps`, `IconRegistry`

## `tempest-react-native-sdk/imaging`

Redimensionar, recortar, girar e comprimir imagens.

**Importação:** `import { ... } from 'tempest-react-native-sdk/imaging';`

**Peers opcionais necessários:** `expo-image-manipulator`

**Componentes e classes** (5): `ImageDecodeError`, `ImageEncodeError`, `ImagingError`, `ImagingUnavailableError`, `UnsupportedImageTypeError`

**Hooks** (2): `useImagePreview`, `useImageProcessing`

**Funções** (13): `base64ByteLength`, `bestSupportedType`, `compressToTarget`, `createThumbnails`, `cropImage`, `encodeImage`, `flipImage`, `layoutResize`, `measurePhotoLuminance`, `readImageInfo`, `resizeImage`, `rotateImage`, `supportsImageType`

**Constantes** (6): `DEFAULT_BACKGROUND`, `DEFAULT_COMPRESS_STEPS`, `DEFAULT_MAX_QUALITY`, `DEFAULT_MIN_QUALITY`, `DEFAULT_QUALITY`, `DEFAULT_TYPE`

**Tipos** (15): `CompressOptions`, `CompressedImage`, `CropRect`, `EncodeOptions`, `ImageInfo`, `ImageProcessingStatus`, `ImageSource`, `ImageType`, `ProcessedImage`, `ResizeFit`, `ResizeOptions`, `Thumbnail`, `ThumbnailSpec`, `UseImagePreviewResult`, `UseImageProcessingResult`

## `tempest-react-native-sdk/ios`

APIs só do iOS: controles SwiftUI, sheet nativo com detents, Liquid Glass, SF Symbols, haptics.

**Importação:** `import { ... } from 'tempest-react-native-sdk/ios';`

**Peers opcionais necessários:** `@expo/ui`, `expo-glass-effect`, `expo-haptics`, `expo-symbols`

**Componentes e classes** (7): `ContextMenu`, `DatePicker`, `GlassSurface`, `NativeSheet`, `SFSymbol`, `Select`, `Switch`

**Hooks** (1): `useLiquidGlass`

**Funções** (4): `assertIOSPlatform`, `canRenderLiquidGlass`, `normalizeDetents`, `triggerHaptic`

**Constantes** (2): `DEFAULT_NATIVE_SHEET_DETENTS`, `HAPTIC_PRESETS`

**Tipos** (16): `ContextMenuItem`, `ContextMenuProps`, `ContextMenuTrigger`, `DatePickerMode`, `DatePickerPresentation`, `DatePickerProps`, `GlassSurfaceProps`, `HapticPreset`, `NativeSheetDetent`, `NativeSheetDragIndicator`, `NativeSheetProps`, `SFSymbolProps`, `SelectOption`, `SelectPresentation`, `SelectProps`, `SwitchProps`

## `tempest-react-native-sdk/layouts`

Layouts de app: `AppTabs`, `ScreenLayout`, `KeyboardAwareScreen`, `BootScreen`.

**Importação:** `import { ... } from 'tempest-react-native-sdk/layouts';`

**Peers opcionais necessários:** nenhum além dos obrigatórios.

**Componentes e classes** (4): `AppTabs`, `BootScreen`, `KeyboardAwareScreen`, `ScreenLayout`

**Tipos** (5): `AppTabItem`, `AppTabsProps`, `BootScreenProps`, `KeyboardAwareScreenProps`, `ScreenLayoutProps`

## `tempest-react-native-sdk/logger`

Logger estruturado com sinks.

**Importação:** `import { ... } from 'tempest-react-native-sdk/logger';`

**Peers opcionais necessários:** nenhum além dos obrigatórios.

**Componentes e classes** (2): `LogOverlay`, `LogViewer`

**Hooks** (1): `useLogEntries`

**Funções** (10): `consoleSink`, `createBufferSink`, `createHttpLogSink`, `createLogBuffer`, `createLogger`, `createWebSocketLogSink`, `filterLogEntries`, `formatLogEntry`, `formatLogTimestamp`, `serializeLogContext`

**Tipos** (17): `CreateLoggerOptions`, `HttpLogSink`, `HttpLogSinkOptions`, `LogBuffer`, `LogBufferOptions`, `LogEntry`, `LogFilter`, `LogLevel`, `LogOverlayProps`, `LogViewerLabels`, `LogViewerProps`, `Logger`, `LoggerSink`, `StoredLogEntry`, `WebSocketLike`, `WebSocketLogSink`, `WebSocketLogSinkOptions`

## `tempest-react-native-sdk/media`

**Importação:** `import { ... } from 'tempest-react-native-sdk/media';`

**Peers opcionais necessários:** `expo-audio`, `expo-document-picker`, `expo-image-manipulator`, `expo-video`

**Componentes e classes** (7): `AudioPlayer`, `AudioRecorder`, `FileUpload`, `ImageCropper`, `ShareActions`, `ShareButton`, `VideoPlayer`

**Funções** (1): `createUploadFormData`

**Constantes** (1): `DEFAULT_PLAYBACK_RATES`

**Tipos** (19): `AudioPlayerLabels`, `AudioPlayerProps`, `AudioRecorderLabels`, `AudioRecorderProps`, `CropOffset`, `FileUploadFile`, `FileUploadProps`, `FileUploadRejection`, `ImageCropResult`, `ImageCropperHandle`, `ImageCropperProps`, `ShareAction`, `ShareActionsLabels`, `ShareActionsProps`, `ShareButtonLabels`, `ShareButtonProps`, `UploadFileInput`, `VideoPlayerLabels`, `VideoPlayerProps`

## `tempest-react-native-sdk/oauth`

Callback de OAuth (leitura e troca de código).

**Importação:** `import { ... } from 'tempest-react-native-sdk/oauth';`

**Peers opcionais necessários:** `expo-auth-session`, `expo-crypto`

**Componentes e classes** (2): `GoogleSignIn`, `OAuthCallbackError`

**Hooks** (1): `useOAuthCallback`

**Funções** (2): `exchangeOAuthCallback`, `readOAuthCallbackParams`

**Tipos** (16): `ExchangeOAuthCallbackOptions`, `GoogleClientId`, `GoogleSignInProps`, `GoogleSignInShape`, `GoogleSignInSize`, `GoogleSignInText`, `GoogleSignInTheme`, `OAuthCallbackErrorReason`, `OAuthCallbackParams`, `OAuthCredential`, `OAuthError`, `OAuthExchangeClient`, `OAuthExchangeRequest`, `ReadOAuthCallbackOptions`, `UseOAuthCallbackOptions`, `UseOAuthCallbackResult`

## `tempest-react-native-sdk/offline`

Sincronização offline e monitoramento de rede.

**Importação:** `import { ... } from 'tempest-react-native-sdk/offline';`

**Peers opcionais necessários:** `expo-network`

**Componentes e classes** (2): `OfflineIndicator`, `StorageFullError`

**Hooks** (3): `useOfflineSync`, `useOnline`, `useSyncStatus`

**Funções** (6): `createOfflineSync`, `higherVersionWins`, `isNetworkStateOnline`, `isQuotaExceededError`, `lastWriteWins`, `watchNetwork`

**Tipos** (20): `NetworkWatcher`, `OfflineIndicatorPosition`, `OfflineIndicatorProps`, `OfflineSync`, `OfflineSyncConfig`, `OutboxCoalesce`, `OutboxEntry`, `OutboxOp`, `PullPage`, `SyncPhase`, `SyncRunSummary`, `SyncState`, `SyncStatus`, `SyncStatusSource`, `SyncTone`, `SyncTrigger`, `UseOfflineSyncOptions`, `UseOfflineSyncResult`, `UseOnlineOptions`, `WatermarkStore`

## `tempest-react-native-sdk/payments`

Helpers de pagamento (status de cartão, contagem do Pix).

**Importação:** `import { ... } from 'tempest-react-native-sdk/payments';`

**Peers opcionais necessários:** nenhum além dos obrigatórios.

**Componentes e classes** (1): `PixCheckout`

**Funções** (3): `describeCardCharge`, `formatPixRemaining`, `isFinalPaymentStatus`

**Constantes** (1): `CARD_STATUS_DETAIL_MESSAGES`

**Tipos** (9): `CardCharge`, `CardChargeRequest`, `PaymentOutcome`, `PaymentOutcomeTone`, `PaymentPayer`, `PaymentStatus`, `PixCharge`, `PixCheckoutLabels`, `PixCheckoutProps`

## `tempest-react-native-sdk/perf`

Monitor de performance e perfil do aparelho.

**Importação:** `import { ... } from 'tempest-react-native-sdk/perf';`

**Peers opcionais necessários:** `expo-device`

**Hooks** (1): `usePerfMonitor`

**Funções** (6): `cachedResponseBytes`, `createInferenceProfiler`, `createPerfMonitor`, `formatDurationMs`, `perfReportToEvent`, `readDeviceProfile`

**Tipos** (19): `BatterySnapshot`, `BatteryStatus`, `CpuPressureState`, `DeviceProfile`, `InferenceProfiler`, `InferenceReport`, `InferenceReportOptions`, `InputTiming`, `InteractionReport`, `InteractionTrace`, `PerfMonitor`, `PerfMonitorOptions`, `PerfSnapshot`, `PerfSupport`, `ProfiledModel`, `ProfiledModelSize`, `TraceCpuCost`, `TraceScope`, `TraceSpan`

## `tempest-react-native-sdk/push`

Notificações push com Expo.

**Importação:** `import { ... } from 'tempest-react-native-sdk/push';`

**Peers opcionais necessários:** `expo-notifications`

**Componentes e classes** (5): `ExpoPushClient`, `PushPermissionDeniedError`, `PushTokenUnavailableError`, `PushUnsubscribeError`, `PushUnsupportedError`

**Hooks** (2): `usePushNotificationListeners`, `usePushSubscription`

**Funções** (7): `addPushNotificationListener`, `addPushResponseListener`, `configureForegroundNotifications`, `getInitialPushResponse`, `isPushSupported`, `mapPushPermission`, `urlBase64ToUint8Array`

**Tipos** (13): `ForegroundNotificationBehavior`, `InitialPushResponseOptions`, `PushAndroidChannel`, `PushClientConfig`, `PushErrorCode`, `PushNotification`, `PushNotificationResponse`, `PushPermission`, `PushPermissionRequestOptions`, `PushSubscribeOptions`, `PushToken`, `UsePushNotificationListenersOptions`, `UsePushSubscriptionResult`

## `tempest-react-native-sdk/query`

Query client próprio: `useQuery`, `useMutation`, paginação, chaves.

**Importação:** `import { ... } from 'tempest-react-native-sdk/query';`

**Peers opcionais necessários:** `expo-network`

**Componentes e classes** (4): `MissingProviderError`, `QueryClient`, `QueryClientProvider`, `QueryProvider`

**Hooks** (5): `useCursorQuery`, `useMutation`, `usePaginatedQuery`, `useQuery`, `useQueryClient`

**Funções** (13): `createQueryClient`, `createQueryKeys`, `emptyOffsetPage`, `focusManager`, `hashKey`, `isCursorPage`, `isOffsetPage`, `keepPreviousData`, `matchesKey`, `onlineManager`, `removeById`, `shouldRetryQuery`, `upsertById`

**Constantes** (3): `CACHE_TIME`, `REFETCH_TIME`, `STALE_TIME`

**Tipos** (31): `CursorPage`, `CursorParams`, `DefaultOptions`, `FetchQueryOptions`, `FocusManager`, `ManagerEventSetup`, `MutateOptions`, `MutationDefaults`, `OffsetPage`, `OffsetParams`, `OnlineManager`, `PageFetchContext`, `QueryClientProviderProps`, `QueryDefaults`, `QueryFilters`, `QueryFunction`, `QueryFunctionContext`, `QueryKey`, `QueryKeys`, `QueryProviderProps`, `QueryState`, `RefetchTrigger`, `RetryValue`, `UseCursorQueryOptions`, `UseCursorQueryResult`, `UseMutationOptions`, `UseMutationResult`, `UsePaginatedQueryOptions`, `UsePaginatedQueryResult`, `UseQueryOptions`, `UseQueryResult`

## `tempest-react-native-sdk/router`

Helpers do Expo Router: `RouteGuard`, `useReturnTo`, `useUrlState`.

**Importação:** `import { ... } from 'tempest-react-native-sdk/router';`

**Peers opcionais necessários:** nenhum além dos obrigatórios.

**Componentes e classes** (1): `RouteGuard`

**Hooks** (2): `useReturnTo`, `useUrlState`

**Tipos** (8): `RouteGuardProps`, `RouteGuardResult`, `UrlState`, `UrlStateDefaults`, `UrlStatePatch`, `UrlStateValue`, `UrlStateWriteOptions`, `UseUrlStateResult`

## `tempest-react-native-sdk/screens`

Telas prontas: onboarding, home, configurações, perfil.

**Importação:** `import { ... } from 'tempest-react-native-sdk/screens';`

**Peers opcionais necessários:** `expo-application`, `expo-audio`, `expo-camera`, `expo-constants`, `expo-location`, `expo-notifications`, `expo-updates`, `react-native-reanimated`, `react-native-worklets`

**Componentes e classes** (18): `EditProfileModal`, `ErrorPage`, `ForceUpdatePage`, `HomeShellScreen`, `MaintenancePage`, `NotFoundPage`, `OnboardingScreen`, `OnboardingSlide`, `PermissionModuleUnavailableError`, `PermissionPage`, `PermissionPrompt`, `ProfilePage`, `QuickActionCard`, `SettingsScreen`, `SettingsShellScreen`, `StatusPage`, `StepIndicator`, `UserProfileCard`

**Hooks** (2): `usePermissionPrompt`, `usePermissionStatus`

**Funções** (1): `compareVersions`

**Constantes** (1): `PERMISSION_PROMPT_DISMISSED_KEY`

**Tipos** (38): `EditProfileLabels`, `EditProfileModalProps`, `ErrorPageProps`, `ForceUpdatePageProps`, `HomeQuickAction`, `HomeShellScreenProps`, `MaintenancePageProps`, `NotFoundPageProps`, `OnboardingScreenProps`, `OnboardingSlideProps`, `OnboardingStep`, `PermissionAsk`, `PermissionDriver`, `PermissionKind`, `PermissionPageProps`, `PermissionPromptContent`, `PermissionPromptGate`, `PermissionPromptLabels`, `PermissionPromptOptions`, `PermissionPromptOutcome`, `PermissionPromptProps`, `PermissionPromptSetting`, `PermissionState`, `PermissionStatus`, `ProfilePageProps`, `ProfileSection`, `ProfileSectionItem`, `ProfileUser`, `QuickActionCardProps`, `RawPermissionResponse`, `SettingsShellLabels`, `SettingsShellScreenProps`, `StatusPageProps`, `StatusPageTone`, `StepIndicatorProps`, `StoreUrls`, `UsePermissionPromptResult`, `UserProfileCardProps`

## `tempest-react-native-sdk/share`

Compartilhamento nativo e área de transferência.

**Importação:** `import { ... } from 'tempest-react-native-sdk/share';`

**Peers opcionais necessários:** `expo-sharing`

**Hooks** (2): `useClipboard`, `useShare`

**Funções** (4): `isShareSupported`, `share`, `shareText`, `writeToClipboard`

**Tipos** (9): `ShareContent`, `ShareFile`, `ShareOutcome`, `SharePayload`, `ShareResult`, `UseClipboardOptions`, `UseClipboardResult`, `UseShareOptions`, `UseShareResult`

## `tempest-react-native-sdk/speech`

Síntese de voz (text-to-speech).

**Importação:** `import { ... } from 'tempest-react-native-sdk/speech';`

**Peers opcionais necessários:** `expo-speech`

**Hooks** (1): `useTextToSpeech`

**Funções** (7): `canPauseSpeech`, `getSpeechVoices`, `isSpeaking`, `pauseSpeaking`, `resumeSpeaking`, `speak`, `stopSpeaking`

**Tipos** (4): `SpeakOptions`, `SpeechVoice`, `TextToSpeechStatus`, `UseTextToSpeechResult`

## `tempest-react-native-sdk/sse`

Server-Sent Events com reconexão.

**Importação:** `import { ... } from 'tempest-react-native-sdk/sse';`

**Peers opcionais necessários:** `expo`

**Funções** (3): `createEventStream`, `createTicketEventStream`, `isRetriableTicketError`

**Tipos** (12): `CreateEventStreamOptions`, `CreateTicketEventStreamOptions`, `EventStreamController`, `EventStreamError`, `EventStreamMessage`, `EventStreamRawEvent`, `EventStreamStatus`, `EventStreamUrl`, `SessionKey`, `SseTicketResponse`, `TicketEventStreamClient`, `TicketEventStreamSource`

## `tempest-react-native-sdk/store`

Store reativo mínimo com seletores.

**Importação:** `import { ... } from 'tempest-react-native-sdk/store';`

**Peers opcionais necessários:** nenhum além dos obrigatórios.

**Funções** (2): `createSelectors`, `createStore`

**Tipos** (8): `CreateStoreOptions`, `CreateStorePersistOptions`, `StateCreator`, `StoreApi`, `StoreListener`, `StorePersistApi`, `UseBoundStore`, `WithSelectors`

## `tempest-react-native-sdk/tabular`

Inferência de modelos tabulares compactos.

**Importação:** `import { ... } from 'tempest-react-native-sdk/tabular';`

**Peers opcionais necessários:** `expo-crypto`, `onnxruntime-react-native`

**Componentes e classes** (12): `CompactFormatError`, `CompactPredictor`, `FeatureShapeError`, `InferenceError`, `ModelFetchError`, `ModelIntegrityUnavailableError`, `ModelLoadError`, `OrtRuntimeUnavailableError`, `PredictorNotReadyError`, `TabularError`, `TabularPredictor`, `UnsupportedGraphError`

**Hooks** (1): `useTabularPredictor`

**Funções** (8): `cacheModelBytes`, `clearModelCache`, `fetchEdgeManifest`, `fetchModelBytes`, `isModelCached`, `isOrtRuntimeAvailable`, `loadEdgePackage`, `validateEdgeManifest`

**Constantes** (6): `DEFAULT_MODEL_CACHE`, `DEFAULT_TABULAR_PROVIDERS`, `MANIFEST_FILENAME`, `ORT_PACKAGE`, `SUPPORTED_COMPACT_SCHEMA`, `SUPPORTED_MANIFEST_SCHEMA`

**Tipos** (22): `CompactKind`, `CompactPredictorInfo`, `EdgeManifest`, `FeatureRow`, `LoadEdgePackageOptions`, `LoadedEdgePackage`, `ManifestInput`, `ManifestModelFile`, `ManifestOutput`, `ManifestRuntime`, `ManifestSource`, `ModelCacheOptions`, `PredictedLabel`, `PredictorLike`, `TabularModelSource`, `TabularPrediction`, `TabularPredictorInfo`, `TabularPredictorOptions`, `TabularPredictorStatus`, `TabularRuntime`, `UseTabularPredictorOptions`, `UseTabularPredictorResult`

## `tempest-react-native-sdk/telemetry`

Telemetria e relatório de erros (PostHog, Sentry, console).

**Importação:** `import { ... } from 'tempest-react-native-sdk/telemetry';`

**Peers opcionais necessários:** `expo-crypto`, `expo-device`, `expo-network`

**Componentes e classes** (1): `TelemetryProvider`

**Hooks** (1): `useTelemetry`

**Funções** (8): `combineTelemetryAdapters`, `consoleTelemetryAdapter`, `createAppErrorReporter`, `createAppErrorTelemetryAdapter`, `createDeviceFacts`, `createPostHogTelemetryAdapter`, `createSentryTelemetryAdapter`, `describeAppError`

**Tipos** (19): `AppErrorDescription`, `AppErrorDeviceSchema`, `AppErrorFlushResult`, `AppErrorPlatform`, `AppErrorQueueEntry`, `AppErrorQueueStorage`, `AppErrorReportSchema`, `AppErrorReporter`, `CreateAppErrorReporterOptions`, `CreateAppErrorTelemetryAdapterOptions`, `CreateDeviceFactsOptions`, `CreatePostHogTelemetryAdapterOptions`, `CreateSentryTelemetryAdapterOptions`, `PostHogLike`, `SentryLike`, `TelemetryAdapter`, `TelemetryEvent`, `TelemetryProviderProps`, `TelemetryUser`

## `tempest-react-native-sdk/testing`

Helpers de teste: render com providers e handlers de mock.

**Importação:** `import { ... } from 'tempest-react-native-sdk/testing';`

**Peers opcionais necessários:** `@testing-library/react-native`

**Funções** (3): `createMockHandlers`, `createTempestWrapper`, `renderWithTempestProviders`

**Constantes** (1): `TEST_SAFE_AREA_METRICS`

**Tipos** (5): `MockHandler`, `MockHandlerInput`, `MockHandlerMethod`, `RenderWithTempestProvidersOptions`, `TempestTestProvidersOptions`

## `tempest-react-native-sdk/ui`

O design system: todos os componentes visuais e o `useToast`.

**Importação:** `import { ... } from 'tempest-react-native-sdk/ui';`

**Peers opcionais necessários:** nenhum além dos obrigatórios.

**Componentes e classes** (130): `AIChat`, `AIChatComposer`, `AIChatTurn`, `Accordion`, `Alert`, `AppBar`, `AppShell`, `AspectRatio`, `AuthForm`, `AuthPage`, `Avatar`, `AvatarGroup`, `Badge`, `Banner`, `BarList`, `BottomNavigation`, `Button`, `Calendar`, `Card`, `Carousel`, `Center`, `Chat`, `ChatBubble`, `ChatComposer`, `Checkbox`, `ChipInput`, `CodeBlock`, `Collapsible`, `Combobox`, `ConditionalWrapper`, `ConfirmDialog`, `Container`, `ContextMenu`, `CopyButton`, `DataList`, `DatePicker`, `DateRangePicker`, `DescriptionList`, `Divider`, `Drawer`, `DropdownMenu`, `EmptyState`, `ErrorState`, `ErrorText`, `ExternalLink`, `FilterBar`, `FilterPanel`, `FloatingActionButton`, `For`, `ForgotPasswordForm`, `Form`, `FormActions`, `FormRow`, `FormSection`, `Grid`, `Hide`, `Icon`, `IconPicker`, `Image`, `Input`, `Kanban`, `Label`, `Lightbox`, `ListSection`, `ListTile`, `LoginForm`, `Markdown`, `Masonry`, `MissingProviderError`, `Modal`, `ModalsProvider`, `Money`, `MultiSelect`, `NavigationRail`, `NotificationCenter`, `Page`, `Pagination`, `PasswordInput`, `PinInput`, `Popover`, `Progress`, `QRCapacityError`, `QRCode`, `Radio`, `RadioGroup`, `RangeSlider`, `RatingStars`, `RefreshIndicator`, `RelativeTime`, `ResetPasswordForm`, `SafeArea`, `Scheduler`, `SearchBar`, `SectionHeader`, `SegmentedControl`, `Select`, `Show`, `Sidebar`, `SignUpForm`, `SignaturePad`, `Skeleton`, `Slider`, `Spacer`, `Sparkline`, `Spinner`, `Stack`, `Stat`, `Stepper`, `StepperInput`, `Switch`, `SyncStatusBadge`, `Tabs`, `Tag`, `Textarea`, `ThemedText`, `ThemedView`, `TimePicker`, `Timeline`, `ToastProvider`, `Toggle`, `ToggleGroup`, `ToggleGroupItem`, `Tooltip`, `Tour`, `TourTarget`, `Transfer`, `TreeView`, `TruncateText`, `VirtualList`, `Wizard`

**Hooks** (3): `useModals`, `useOptionLabels`, `useToast`

**Funções** (37): `activeNavKey`, `aiChatStrings`, `applyFilters`, `applyKanbanMove`, `authEmail`, `authObject`, `authPassword`, `buildBarListRows`, `createAuthFields`, `createAuthSchemas`, `describeFilter`, `encodeQR`, `estimatePasswordStrength`, `filtersFromSearchParams`, `filtersToQueryParams`, `filtersToSearchParams`, `forgotPasswordSchema`, `formatCell`, `isGenerating`, `lastAssistantId`, `loginSchema`, `matrixToPath`, `operatorsFor`, `parseInline`, `parseMarkdown`, `receiptLabel`, `resetPasswordSchema`, `resolveDateRangePreset`, `resolveReceiptState`, `roleLabel`, `signUpSchema`, `tailSignature`, `toOptions`, `turnTime`, `visibleTurns`, `withAllOption`, `withEmptyOption`

**Constantes** (9): `ALL_OPTION_VALUE`, `DEFAULT_AUTH_FORM_LABELS`, `DEFAULT_GROUP_WINDOW_MS`, `FORGOT_PASSWORD_FIELDS`, `LOGIN_FIELDS`, `PRESET_LABEL_KEYS`, `RELATIVE_RANGE_PRESETS`, `RESET_PASSWORD_FIELDS`, `SIGN_UP_FIELDS`

**Tipos** (328): `AIChatAttachment`, `AIChatComposerHandle`, `AIChatComposerProps`, `AIChatMessage`, `AIChatProps`, `AIChatRole`, `AIChatStrings`, `AIChatTurnProps`, `AIChatVote`, `AccordionItem`, `AccordionProps`, `AlertAppearance`, `AlertProps`, `AlertVariant`, `AppBarProps`, `AppBarTone`, `AppShellProps`, `AspectRatioProps`, `AuthField`, `AuthFieldLists`, `AuthFieldName`, `AuthFieldRenderProps`, `AuthFieldType`, `AuthFormLabels`, `AuthFormProps`, `AuthFormValues`, `AuthLocale`, `AuthPageAside`, `AuthPageBackAction`, `AuthPageHeadingLevel`, `AuthPageProps`, `AuthPageVariant`, `AuthPresetProps`, `AuthSchema`, `AuthSchemaIssue`, `AuthSchemaMessages`, `AuthSchemaResult`, `AuthSchemas`, `AvatarGroupItem`, `AvatarGroupProps`, `AvatarProps`, `AvatarSize`, `AvatarStatus`, `BadgeAppearance`, `BadgeProps`, `BadgeShape`, `BadgeSize`, `BadgeTone`, `BadgeVariant`, `BannerProps`, `BannerVariant`, `BarListItem`, `BarListProps`, `BarListRow`, `BarListSort`, `BottomNavigationItem`, `BottomNavigationProps`, `Breakpoint`, `BuildBarListRowsOptions`, `ButtonProps`, `ButtonSize`, `ButtonVariant`, `CalendarProps`, `CardPadding`, `CardProps`, `CardVariant`, `CarouselProps`, `CenterAxis`, `CenterProps`, `ChatAttachment`, `ChatAttachmentKind`, `ChatBubbleProps`, `ChatComposerHandle`, `ChatComposerProps`, `ChatDay`, `ChatLocale`, `ChatMessage`, `ChatMessageAction`, `ChatProps`, `ChatQuote`, `ChatReaction`, `ChatReceipt`, `ChatReceiptState`, `ChatRun`, `ChatSection`, `CheckboxProps`, `ChipInputProps`, `CodeBlockProps`, `CodeLanguage`, `CollapsibleProps`, `ComboboxOption`, `ComboboxProps`, `ConditionalWrapperProps`, `ConfirmDialogProps`, `ConfirmModalOptions`, `ContainerProps`, `ContainerSize`, `ContextMenuEntry`, `ContextMenuItem`, `ContextMenuProps`, `ContextMenuTrigger`, `CopyButtonProps`, `DataListCellFormat`, `DataListExpandProps`, `DataListKey`, `DataListNumericFormat`, `DataListProps`, `DatePickerMode`, `DatePickerProps`, `DateRange`, `DateRangeChangeDetail`, `DateRangePickerProps`, `DateRangePreset`, `DayWindow`, `DescriptionListItem`, `DescriptionListProps`, `DividerAlign`, `DividerOrientation`, `DividerProps`, `DividerSpacing`, `DividerVariant`, `DrawerPlacement`, `DrawerProps`, `DropdownMenuEntry`, `DropdownMenuPlacement`, `DropdownMenuProps`, `EmptyStateProps`, `ErrorStateProps`, `ErrorTextProps`, `ExternalLinkProps`, `Filter`, `FilterBarProps`, `FilterField`, `FilterFieldType`, `FilterOperator`, `FilterPanelLabels`, `FilterPanelProps`, `FilterRouteParams`, `FilterWords`, `FiltersToQueryParamsOptions`, `FiltersToSearchParamsOptions`, `FloatingActionButtonPosition`, `FloatingActionButtonProps`, `FloatingActionButtonSize`, `FloatingActionButtonVariant`, `ForProps`, `ForgotPasswordFormLabels`, `ForgotPasswordFormLinks`, `ForgotPasswordFormProps`, `FormActionsAlign`, `FormActionsProps`, `FormLayout`, `FormProps`, `FormRowProps`, `FormSectionProps`, `GridProps`, `HideProps`, `IconPickerProps`, `IconProps`, `ImageProps`, `InputProps`, `InputSize`, `KanbanCard`, `KanbanColumn`, `KanbanLocale`, `KanbanMove`, `KanbanProps`, `LabelProps`, `LabelTone`, `LightboxItem`, `LightboxProps`, `ListSectionProps`, `ListTileProps`, `LoginFormLabels`, `LoginFormLinks`, `LoginFormProps`, `MarkdownAlign`, `MarkdownBlock`, `MarkdownInline`, `MarkdownProps`, `MasonryProps`, `MediaLocale`, `ModalProps`, `ModalSize`, `ModalsApi`, `ModalsProviderProps`, `MoneyProps`, `MultiSelectOption`, `MultiSelectProps`, `NavigationRailItem`, `NavigationRailLabelVisibility`, `NavigationRailProps`, `NotificationCenterProps`, `OpenModalOptions`, `OptionEntry`, `OptionLabels`, `PageProps`, `PaginationProps`, `PasswordInputProps`, `PasswordStrength`, `PinInputProps`, `PinInputSize`, `PinInputType`, `PlacedEvent`, `PopoverPlacement`, `PopoverProps`, `ProgressProps`, `ProgressVariant`, `QRCodeProps`, `QREncodeOptions`, `QRErrorCorrection`, `QRMatrix`, `QRMode`, `RadioGroupProps`, `RadioProps`, `RangeSliderProps`, `RangeValue`, `RatingSize`, `RatingStarsProps`, `RefreshIndicatorProps`, `RelativeRangePresetId`, `RelativeTimeLocale`, `RelativeTimeProps`, `ResetPasswordFormLabels`, `ResetPasswordFormLinks`, `ResetPasswordFormProps`, `ResolvedDateRange`, `ResponsiveValue`, `SafeAreaEdge`, `SafeAreaProps`, `SchedulerEvent`, `SchedulerProps`, `SearchBarProps`, `SectionHeaderAlign`, `SectionHeaderLevel`, `SectionHeaderProps`, `SegmentedControlOption`, `SegmentedControlProps`, `SelectBareProps`, `SelectBaseProps`, `SelectChipProps`, `SelectFieldProps`, `SelectOption`, `SelectProps`, `ShowProps`, `SidebarEntry`, `SidebarItem`, `SidebarProps`, `SidebarSection`, `SidebarSeparator`, `SignUpFormLabels`, `SignUpFormLinks`, `SignUpFormProps`, `SignaturePadHandle`, `SignaturePadProps`, `SkeletonProps`, `SkeletonVariant`, `SliderProps`, `SpacerAxis`, `SpacerProps`, `SparklineLocale`, `SparklineProps`, `SparklineVariant`, `SpinnerProps`, `SpinnerSize`, `StackAlign`, `StackDirection`, `StackJustify`, `StackProps`, `StatProps`, `StatTone`, `StatTrend`, `StepItem`, `StepperInputProps`, `StepperInputSize`, `StepperProps`, `SwitchProps`, `SyncStatusBadgeProps`, `SyncStatusBadgeSource`, `SyncStatusBadgeState`, `SyncStatusBadgeTone`, `TabItem`, `TabsProps`, `TagProps`, `TagSize`, `TagVariant`, `TempestLocale`, `TextareaProps`, `ThemedTextProps`, `ThemedTextType`, `ThemedViewProps`, `TimePickerProps`, `TimelineItem`, `TimelineMarker`, `TimelineProps`, `ToastAlign`, `ToastApi`, `ToastOptions`, `ToastPosition`, `ToastProviderProps`, `ToastVariant`, `ToggleGroupItemProps`, `ToggleGroupProps`, `ToggleGroupType`, `ToggleProps`, `ToggleSize`, `ToggleVariant`, `Token`, `TokenKind`, `TooltipPlacement`, `TooltipProps`, `TourLabels`, `TourPlacement`, `TourProps`, `TourStep`, `TourTargetProps`, `TransferItem`, `TransferProps`, `TransferSide`, `TreeActionLabels`, `TreeNode`, `TreeViewProps`, `TruncateTextProps`, `VirtualListProps`, `WeekStart`, `WizardControls`, `WizardProps`, `WizardStep`

## `tempest-react-native-sdk/utils`

Utilitários gerais: strings, números, datas, máscaras, `HttpClient`.

**Importação:** `import { ... } from 'tempest-react-native-sdk/utils';`

**Peers opcionais necessários:** `expo-crypto`

**Componentes e classes** (1): `HttpClient`

**Funções** (59): `assertNever`, `camelCase`, `capitalize`, `chunk`, `clamp`, `compareValues`, `createHttpClient`, `createInMemoryCsrfAdapter`, `createJsonStorage`, `createZip`, `debounce`, `deepMerge`, `foldText`, `formatBytes`, `formatCPF`, `formatCents`, `formatCompactNumber`, `formatCpf`, `formatCurrency`, `formatDate`, `formatDateForInput`, `formatDateTime`, `formatDateTimeForInput`, `formatPercent`, `formatPhone`, `formatPhoneBR`, `formatTime`, `groupBy`, `isDefined`, `isEmpty`, `isNumber`, `isPlainObject`, `isString`, `kebabCase`, `memoizeOne`, `omit`, `once`, `onlyDigits`, `percentOf`, `pick`, `pluralize`, `randomId`, `range`, `relativeDayLabel`, `relativeTime`, `safeAttachmentUrl`, `safeImageUrl`, `safeLinkUrl`, `setDevBuild`, `sleep`, `slugify`, `storage`, `throttle`, `toCsv`, `truncate`, `uniqueBy`, `validateWithSchema`, `withTimeout`, `writeXlsx`

**Constantes** (1): `ABSENT_TEXT`

**Tipos** (31): `AuthAdapter`, `CreateZipOptions`, `CsrfAdapter`, `CsvColumn`, `CsvOptions`, `DeepPartial`, `FormatCentsOptions`, `FormatFallbackOptions`, `FormatPercentOptions`, `FormatPhoneOptions`, `HttpClientConfig`, `HttpError`, `HttpMethod`, `HttpRequestOptions`, `HttpRetryOptions`, `JsonStorage`, `RelativeDayLabelOptions`, `RelativeDayLabels`, `RelativeTimeFormatLocale`, `RequestOptions`, `ResponseType`, `RetryOptions`, `SafeParseSchemaLike`, `SchemaIssue`, `SchemaLike`, `SchemaValidation`, `StandardSchemaLike`, `StorageCodec`, `ZipEntry`, `ZipLevel`, `ZipProgress`

## `tempest-react-native-sdk/vision`

Pós-processamento de visão computacional (YOLO, NMS, labels).

**Importação:** `import { ... } from 'tempest-react-native-sdk/vision';`

**Peers opcionais necessários:** `onnxruntime-react-native`

**Componentes e classes** (26): `BoundingBox`, `Boxes`, `ClassificationResults`, `Classifier`, `DetectionResults`, `Detector`, `ExecuTorchRuntimeUnavailableError`, `ImageLoadError`, `InferenceError`, `LabelMapError`, `LowLuminanceError`, `Mask`, `Masks`, `ModelLoadError`, `NoDetectionsError`, `OrtRuntimeUnavailableError`, `OrtSession`, `OrtVisionError`, `Probs`, `ProviderNotAvailableError`, `RGBImage`, `SegmentationResults`, `Segmenter`, `SpeedTimer`, `TensorBufferPool`, `VisionTask`

**Funções** (43): `asFloat32Array`, `batchedNms`, `classificationNumClasses`, `computeImageLuminance`, `declaredShapesFrom`, `decodeUtf8`, `decodeYolo`, `decodeYoloAnchors`, `decodeYoloSeg`, `defaultLabels`, `detectionNumClasses`, `fromCv2`, `isExecuTorchRuntimeAvailable`, `isLuminanceAcceptable`, `isOrtRuntimeAvailable`, `isUltralyticsClassifier`, `letterbox`, `letterboxToTensorData`, `loadExecuTorchRuntime`, `loadImage`, `loadOrtRuntime`, `modelNames`, `nms`, `normalize`, `parseNames`, `readModelMetadata`, `requireDetections`, `resize`, `resizeToTensorData`, `resolveInputSize`, `resolveLabels`, `resolveNormalization`, `segmentationNumClasses`, `softmax`, `spatialInputSize`, `toCHW`, `toCv2`, `toFloat32`, `toFloat32Tensor`, `toTensor`, `topK`, `writePlanarFloat32`, `zeroTensorData`

**Constantes** (15): `COCO_CLASSES`, `CUSTOM_NORMALIZATION`, `DEFAULT_MODEL_CACHE`, `DEFAULT_PROVIDERS`, `DEFAULT_TENSOR_TYPE`, `EXECUTORCH_BLOB_UTIL_PACKAGE`, `EXECUTORCH_PACKAGE`, `GRAPH_OPTIMIZATION_KEY`, `IDENTITY_MEAN`, `IDENTITY_STD`, `IMAGENET_MEAN`, `IMAGENET_STD`, `LUMINANCE_SAMPLE_MAX_EDGE`, `ORT_PACKAGE`, `QUANTIZATION_KEY`

**Tipos** (47): `ClassProbability`, `ClassificationResult`, `ClassifierOptions`, `ClassifierPredictOptions`, `DeclaredDim`, `DeclaredShape`, `DecodeYoloAnchorsOptions`, `DecodeYoloOptions`, `DecodeYoloSegOptions`, `DecodedAnchors`, `DecodedDetection`, `DecodedSegmentation`, `DetectionResult`, `DetectorHead`, `DetectorOptions`, `DetectorPredictOptions`, `ExecuTorchCvModuleLike`, `ExecuTorchRuntime`, `ExecuTorchTaskFactoryLike`, `FusedLetterboxResult`, `FusedResizeResult`, `ImageInput`, `LabelSpec`, `LetterboxResult`, `LuminanceSource`, `ModelSource`, `Normalization`, `OrtInferenceSession`, `OrtRuntime`, `OrtSessionOptions`, `OrtTensor`, `OrtTensorConstructor`, `OrtTensorData`, `OrtTensorType`, `OrtValueMetadata`, `PixelData`, `PixelFormat`, `ProviderSpec`, `ResolveInputSizeOptions`, `ResolveLabelsOptions`, `ResolvedNormalization`, `SegmentationResult`, `SegmenterHead`, `SegmenterOptions`, `SegmenterPredictOptions`, `Speed`, `TopKResult`

## `tempest-react-native-sdk/webrtc`

Ajustes e métricas de WebRTC (bitrate, Opus, qualidade do link).

**Importação:** `import { ... } from 'tempest-react-native-sdk/webrtc';`

**Peers opcionais necessários:** `react-native-webrtc`

**Componentes e classes** (3): `MediaStreamView`, `ScreenCaptureUnavailableError`, `WebRtcUnavailableError`

**Hooks** (3): `useLinkStats`, `useScreenCapture`, `useUserMedia`

**Funções** (18): `classifyMediaError`, `createLinkStatsSampler`, `createPeerMesh`, `enumerateMediaDevices`, `getDisplayMedia`, `getUserMedia`, `isScreenCaptureSupported`, `isWebRtcAvailable`, `readAvailableOutgoingKbps`, `readQualityLimitation`, `readRelayed`, `readRoundTripMs`, `resolveDegradation`, `scaleForRoom`, `setSenderBitrate`, `setTunedLocalDescription`, `stopMediaStream`, `tuneOpus`

**Constantes** (4): `BOOTSTRAP_DATA_CHANNEL_LABEL`, `MESH_DATA_QUEUE_LIMIT`, `WEBRTC_CONFIG_PLUGIN`, `WEBRTC_PACKAGE`

**Tipos** (53): `LinkStats`, `LinkStatsKind`, `LinkStatsSampler`, `LinkStatsSamplerOptions`, `MediaAccessError`, `MediaAccessErrorKind`, `MediaDeviceKindLabel`, `MediaStreamViewProps`, `MeshData`, `MeshDataListener`, `MeshMessage`, `MeshPeer`, `MeshQuality`, `MeshSlot`, `MeshSlotKind`, `MeshState`, `MeshStatsOptions`, `OpusProfile`, `OpusProfileMap`, `PeerMesh`, `PeerMeshOptions`, `ScreenCaptureStatus`, `TunedDescriptionResult`, `UseLinkStatsOptions`, `UseScreenCaptureOptions`, `UseScreenCaptureResult`, `UseUserMediaApi`, `UseUserMediaOptions`, `UserMediaStatus`, `WebRtcConfiguration`, `WebRtcDataChannelEventLike`, `WebRtcDataChannelInit`, `WebRtcDataChannelLike`, `WebRtcDescriptionTarget`, `WebRtcDisplayMediaConstraints`, `WebRtcEncodingLike`, `WebRtcEventHandler`, `WebRtcIceCandidateEventLike`, `WebRtcMediaConstraints`, `WebRtcMediaDeviceInfo`, `WebRtcMediaStreamLike`, `WebRtcMediaStreamTrackLike`, `WebRtcPeerConnectionLike`, `WebRtcRtpSenderLike`, `WebRtcSendParametersLike`, `WebRtcSenderLike`, `WebRtcSessionDescriptionInit`, `WebRtcSessionDescriptionLike`, `WebRtcStatsReportLike`, `WebRtcStatsSource`, `WebRtcTrackConstraints`, `WebRtcTrackEventLike`, `WebRtcTransceiverLike`

## `tempest-react-native-sdk/ws`

WebSocket com heartbeat e reconexão.

**Importação:** `import { ... } from 'tempest-react-native-sdk/ws';`

**Peers opcionais necessários:** `expo-network`

**Componentes e classes** (1): `WebSocketOpenError`

**Hooks** (1): `useWebSocket`

**Funções** (2): `createWebSocket`, `isRejectionCloseCode`

**Constantes** (1): `HEARTBEAT_CLOSE_CODE`

**Tipos** (9): `CreateWebSocketOptions`, `UseWebSocketOptions`, `UseWebSocketResult`, `WebSocketController`, `WebSocketLostReason`, `WebSocketMessage`, `WebSocketOpenErrorCode`, `WebSocketPayload`, `WebSocketStatus`
