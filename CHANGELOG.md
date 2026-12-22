# Changelog

All notable changes to `tempest-react-native-sdk` are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- `CameraPreview` photo capture: a `ref` exposing `CameraPreviewHandle.takePicture(options?)` (`CameraTakePictureOptions` → `CameraPicture` with `uri`, `width`, `height`, `base64?`, `exif?`), a `flash` prop (`'off' | 'on' | 'auto'`) applied at capture, separate from `enableTorch`, and `CameraCaptureError` with `code` (`not-ready`, `unavailable`, `permission`, `capture-failed`) in `tempest-react-native-sdk/camera`. (#101)
- `CameraPreview` light meter: `onLightLevel` + `lightMeter` (`intervalMs`, `lowLightLux`, `discardCapture`, `onError`) and `CameraPreviewHandle.measureLight()`, estimating EV100 and approximate lux from the EXIF of silent metering captures (`expo-camera` has no frame access), plus the pure `estimateSceneLight`, `DEFAULT_LOW_LIGHT_LUX` and the `CameraLightReading` / `CameraLightSource` / `CameraLightMeterOptions` types in `tempest-react-native-sdk/camera`. (#102)
- `formatDurationMs(value, { locale, maxUnit, decimals, fallback })` with `DurationMaxUnit` and `FormatDurationMsOptions` in `tempest-react-native-sdk/perf`, using cached `Intl.NumberFormat` and unit promotion on the printed value, plus `formatPercent(value, { locale })` in `tempest-react-native-sdk/utils`. (#88)
- `StatusPage`, `StatusPageProps` and `StatusPageTone` in `tempest-react-native-sdk/screens` as the shared shell for `NotFoundPage`, `ErrorPage`, `ForceUpdatePage` and `MaintenancePage`. (#85)
- `xAxisFormatter`, `tooltipLabelFormatter`, `referenceLines` (extending the Y domain) and `seriesStyle` on cartesian charts (`AreaChart`, `BarChart`, `LineChart`), plus `loading` and `emptyState` states across all five charts (`Area`, `Bar`, `Line`, `Pie`, `Radar`) in `tempest-react-native-sdk/charts`, with `tempest.charts.*` i18n keys. (#89)
- `DateRangePicker` presets (`presets`, `preset`, `RELATIVE_RANGE_PRESETS`, `PRESET_LABEL_KEYS`, `resolveDateRangePreset`), `onChange(range, { preset })` detail argument, `withTime` hour/minute controls localized via `Intl`, and `tempest.dateRange.*` i18n keys in `tempest-react-native-sdk/ui`. (#86)
- Expandable rows (`renderExpanded`, controlled `expandedKeys` + `onExpandedChange` union `DataListExpandProps`) and declarative `formatCell(value, format, locale)` helper in `tempest-react-native-sdk/ui` (`DataList`), with `tempest.dataTable.details` / `tempest.dataTable.expandRow` i18n keys. (#87)
- `PushTokenUnavailableError` in `tempest-react-native-sdk/push`, thrown by `ExpoPushClient.subscribe` when no push token can be obtained (Expo Go on Android, simulator, missing `projectId`), with the original failure on `cause`. (#93)
- `LiveRouteMap` and `LiveRouteMapLegend` (with road snapping, pan gesture via `react-native-gesture-handler`, marker panels, stale/visited/badge/emphasis states, scale bar and ETA announcements) in `tempest-react-native-sdk/geo`. (#77)
- `tempest-react-native-sdk/forms` also exports `formatCPF`, `formatPhone` and `FormatPhoneOptions` (the same functions as `/utils`), so every form mask is importable from one entry. (#94)
- `RoutingError` in `tempest-react-native-sdk/geo`, with `status`, OSRM `code` and `cause`, rejected by `createOSRMBackend` on HTTP errors, missing routes and network failures. (#95)
- `PageFetchContext` in `tempest-react-native-sdk/query`: the `{ signal }` passed as the second argument of the `useCursorQuery` / `usePaginatedQuery` `queryFn`. (#93)
- `FieldError.types` and the `MultipleFieldErrors` type in `tempest-react-native-sdk/forms`, filled by `zodResolver` with `criteriaMode: 'all'`. (#94)
- `UrlState<T>` in `tempest-react-native-sdk/router`, the state type of `useUrlState` with boolean defaults widened to `boolean`. (#94)
- `FilterRouteParams`, `FiltersToSearchParamsOptions` and the `{ format: 'object' }` option of `filtersToSearchParams` in `tempest-react-native-sdk/ui`, for the Expo Router params object. (#94)
- `TempestLocale` (`'pt-BR' | 'en'` or any BCP 47 tag) in `tempest-react-native-sdk/i18n` and `/ui`, plus `DEFAULT_TEMPEST_LOCALE` and `TempestTableLocale` in `/i18n`: one type for every component `locale` prop. (#96)
- `Modal`, `ConfirmDialog`, `ErrorState` and `Banner` read the `I18nProvider` catalog (`tempest.common.close`, `tempest.confirmDialog.*`, `tempest.errorState.*`), falling back to their built-in English table for an `en`/`en-*` provider locale; all four take a `locale` prop and `Banner` a `closeLabel`. (#96)
- `CopyButton` reads `tempest.copyButton.copy` / `tempest.copyButton.copied` from the catalog, and `TEMPEST_MESSAGES` carries both keys. (#96)
- `Drawer`, `Alert`, `Lightbox`, `AppBar`, `Sidebar`, `NavigationRail`, `Spinner`, `Progress`, `OfflineIndicator`, `Tag`, `TruncateText`, `TreeView`, `Tour`, `Kanban`, `Pagination`, `Carousel`, `Wizard`, `BottomSheet` (`/animated`) and the onboarding `StepIndicator` (`/screens`) read the `I18nProvider` catalog through their `tempest.*` keys (new native keys `tempest.appBar.back`, `tempest.truncateText.*`, `tempest.treeView.*`, `tempest.tour.*`, `tempest.kanban.move*`, `tempest.pagination.goTo`, `tempest.carousel.label`, `tempest.bottomSheet.backdrop`, `tempest.stepIndicator.*`), and all take `locale?: TempestLocale`; `Tour` gains `labels` (with the exported `TourLabels` type), `BottomSheet` gains `closeLabel` and `backdropLabel`, and `TreeActionLabels` is exported from `/ui`. (#96)
- Form, date and data components read the `I18nProvider` catalog and take `locale?: TempestLocale`: `Combobox`, `MultiSelect` and the native picker sheet (`tempest.picker.*`), `SearchBar` (`tempest.searchBar.*`, new `clearLabel`), `PasswordInput` (`tempest.password.*`), `StepperInput` (`tempest.stepper.*`, `labels` may now set one name), `RangeSlider` (`tempest.rangeSlider.*`), `useOptionLabels(locale?)` (`tempest.select.*`), `SignaturePad`, `FileUpload` (`tempest.upload.title` / `.remove`), `ImageCropper`, `DatePicker` (`tempest.datePicker.*`), `TimePicker`, `Calendar`, `DateRangePicker` (now also `tempest.calendar.*`), `Scheduler` (`tempest.scheduler.grid` / `.allDay`), `FilterBar` (`tempest.filterBar.*`, operators under `tempest.filterBar.operators.*`), `FilterPanel`, `Transfer`, `NotificationCenter`, `Sparkline`, `CodeBlock` (`tempest.codeBlock.*`), `Markdown` (`tempest.markdown.table`) and the Android `MaterialDatePicker` (`tempest.materialDatePicker.*`); every new key is in `TEMPEST_MESSAGES`. (#96)
- `StorageAdapter.persistent` (optional): `false` on `createMemoryStorage()` and on the in-memory fallback of `createExpoStorage()`, `true` on AsyncStorage, omitted means persistent. (#93)

- `showAccentBorder` on `ToastProvider` and `ToastOptions` in `tempest-react-native-sdk/ui` to hide the 4px colored left accent of toasts (default `true`), and a `toast` prop on `AppProviders` that forwards `ToastProvider` props (e.g. `toast={{ showAccentBorder: false }}`). (#103)

### Changed

- `Calendar`, `FilterBar`, `FilterPanel`, `Transfer`, `NotificationCenter`, `Sparkline`, `CodeBlock` and `Markdown` follow the `I18nProvider` locale when no `locale` prop is given (they used to default to pt-BR regardless), and their `locale` props widen to `TempestLocale` (`NotificationCenter` still takes `'pt'`); output with no provider is unchanged. `CodeBlock`, `Markdown`, `DatePicker` and `DateRangePicker` pass their raw `locale` to the nested `CopyButton`, `CodeBlock`, `Calendar` and `TimePicker`, so the app catalog reaches them. (#96)
- **Breaking:** `usePushSubscription().subscribe` / `unsubscribe` no longer reject after setting `error`: they resolve once settled and expose the failure on `error` only, so `void push.subscribe()` no longer raises an unhandled rejection. (#95)
- **Breaking:** `ExpoPushClient.subscribe` rejects with `PushTokenUnavailableError` (original failure on `cause`) when the OS cannot hand out a push token, instead of the raw error. (#93)
- **Breaking:** `createTicketEventStream` now reconnects when the ticket request fails on the network: `isRetriableTicketError` treats the raw `fetch` `TypeError` rethrown by `createApiClient` as retriable, while a ticket response without a `ticket` still stops at `status: "error"`. (#93)
- **Breaking:** `useCursorQuery` drops a `fetchNextPage` batch that lands after the cached pages were refetched or replaced instead of appending it (duplicates/holes), and aborts it on unmount; `useCursorQuery` and `usePaginatedQuery` now pass `{ signal }` (new `PageFetchContext` type) as the second argument of `queryFn`. (#93)
- **Breaking:** `useFormContext()` is typed `UseFormReturn<T> | null`, matching what it returns outside a `FormProvider`; callers that relied on the non-null type now have to handle `null`. (#94)
- **Breaking:** `formState.isValid` no longer starts `true`: like react-hook-form, the form is validated silently (no error shown) on mount and after every value change, so `disabled={!isValid}` keeps an empty required form from being sent. (#94)
- **Breaking:** `CopyButton` without `locale` follows the `I18nProvider` and, with no provider, defaults to pt-BR ("Copiar") instead of English; pass `locale="en"` to keep "Copy". (#96)
- `RelativeTime`, `Money`, `Pagination`, `Wizard`, `Carousel`, `Scheduler`, `DatePicker` and `TimePicker` take `locale?: TempestLocale` and, without the prop, follow the `I18nProvider` locale before falling back to pt-BR; old values keep working (`'pt'` in `RelativeTime`, any BCP 47 tag elsewhere). (#96)
- `Tour` and `Kanban` without `locale` follow the `I18nProvider` locale (English under an `en`/`en-*` provider) instead of always pt-BR, and their `locale` accepts any `TempestLocale` (`KanbanLocale` stays as a deprecated alias); `Pagination`, `Carousel` and `Wizard` now let an app catalog `tempest.*` key override their text; `TEMPEST_MESSAGES` carries the native `tempest.kanban.card` hint (the one the board has always shown). With no provider every default stays the same pt-BR text. (#96)
- **Breaking:** `CodeBlock` passes its `locale` (default `"pt-BR"`) to the copy button, so the region name and the button no longer mix Portuguese and English. (#95)

### Deprecated

- `formatCpf` in `tempest-react-native-sdk/utils` is now an alias of `formatCPF` (identical output); use `formatCPF`. (#94)
- `LineChartProps.stack` is deprecated (kept optional for backwards compatibility within 0.x, matching the web SDK where `LineChart` ignores `stack`). (#89)

### Fixed

- Close an open `LiveRouteMap` marker panel on Android hardware/gesture back (`BackHandler`) via `onMarkerOpenChange(null)` before letting back navigate away. (#91)
- `createTempestAuth` no longer ends the session when a request gets `401` and the refresh fails transiently (network error, timeout/abort, `408`, `429` or 5xx); any other refresh failure (`400`, `401`, `403`, `404`, `422`, `InvalidAuthResponseError`, …) signs out, and the request surfaces its original `401`. A `401` on the replay with a fresh token still ends the session even when a concurrent refresh failed transiently. (#93)
- `TempestApiError` now keeps `retryAfter` from the `Retry-After` header, so `respectRetryAfter` applies to 429/503 retries in `createApiClient`. (#93)
- `QueryClient.invalidateQueries` aborts and restarts a fetch already in flight for an observed key instead of joining it, so a response sent before the change is no longer cached as fresh; callers of the aborted fetch get the refetch result, even when it settled before the aborted one. (#93)
- `useMutation` returns stable `mutate`/`mutateAsync` that run the latest options, and an error thrown by `onSuccess`/`onSettled` no longer calls `onError` after a successful write nor runs `onSettled` twice; it rejects `mutateAsync` and becomes the mutation `error`. An error thrown by `onError` no longer skips `onSettled`, and the mutation `error` is the same error that rejects `mutateAsync`. (#93)
- `useDelete` and `useDeleteMany` remove the `oneQueryKey` of each deleted record from the query cache (failed ids in `useDeleteMany` stay cached). (#93)
- A `useOne` still mounted (and enabled) on a record deleted by `useDelete`/`useDeleteMany` now refetches it and settles on the backend's answer (typically a `404` as `error`, with `data` `undefined`) instead of staying `pending` forever. (#93)
- `createStore` persistence keeps a `setState` made before hydration finished (it no longer clobbers the stored state before it is read nor gets overwritten by it), and `persist.onFinishHydration` registered after hydration runs the listener right away; concurrent `persist.rehydrate()` calls share one hydration. (#93)
- `ExpoPushClient.subscribe` rolls the device registration back (`unregisterForNotificationsAsync`) and clears the subscribed flag when `onSubscribe` fails on a device that was not subscribed before the call, so the device no longer receives push the backend never stored while the client reports not subscribed; an already-subscribed device (re-subscribe on launch) keeps its registration when the backend call fails transiently. (#93)
- `createOfflineSync` no longer reports `persisted: true` when the outbox only lives in memory: `StorageAdapter` gains an optional `persistent` flag (`false` on `createMemoryStorage()` and on the `createExpoStorage()` in-memory fallback, `true` on AsyncStorage; omitted means persistent) that drives `SyncState.persisted`. (#93)
- `useNotificationInbox` reads `onChange` through a ref, so an inline callback keeps `add` / `markRead` / `remove` / ... stable and an effect depending on `add` no longer loops ("Maximum update depth exceeded"). (#93)
- `createPeerMesh` now emits the `reconnecting` and `failed` states `MeshState` already declared: `reconnecting` (`"ice_disconnected"`) while no link is up and one is `disconnected`, `failed` (detail: the peer id) when the last link's connection fails, and `onNotice("link_failed")` for every failed link instead of dropping it silently. (#93)
- `validateCNPJ`, `formatCNPJ`, `unmask` and `CNPJInput` in `tempest-react-native-sdk/forms` accept the alphanumeric CNPJ (IN RFB 2.229/2024, e.g. `12.ABC.345/01DE-35`), case-insensitively, keeping letters upper-cased in the mask; `CNPJInput` now opens the text keyboard with `autoCapitalize="characters"`. Numeric CNPJs validate as before. (#94)
- `pixKeyType` and `normalizePixKey` in `tempest-react-native-sdk/br` recognize an alphanumeric CNPJ key (`12.ABC.345/01DE-35`, normalized upper-case to `12ABC34501DE35`) with the same rules as `validateCNPJ`. (#94)
- `zodResolver` with `criteriaMode: 'all'` keeps the first issue as `type`/`message` and lists every issue of the field in the new `FieldError.types` (`MultipleFieldErrors`, exported from `tempest-react-native-sdk/forms`), instead of overwriting the error with the last issue. (#94)
- `zodResolver` files a schema-level issue (empty path) under `errors.root`, the key `setError('root', ...)` writes, instead of `errors._root`; `validateForm` keeps `_root` (web SDK parity). (#94)
- `useViaCEP` clears `data` when `lookup` rejects an invalid CEP, instead of keeping the previous address next to the error. (#94)
- `reverseGeocode(coord, { uf })` in `tempest-react-native-sdk/br` falls back to the nearest municipality of that `uf` when the point is inside none of its polygons, instead of a nationwide search that could answer with another state. (#94)
- `PixCheckout` in `tempest-react-native-sdk/payments` draws the QR on the device from `br_code` with `QRCode` when the charge has no well-formed `qr_code_base64` (OpenPix), like the web SDK, instead of showing only the copia-e-cola line. (#94)
- `filtersFromSearchParams` in `tempest-react-native-sdk/ui` also reads the Expo Router params object (`useLocalSearchParams()`, a repeated param as an array), and `filtersToSearchParams(filters, { format: 'object' })` returns one for `router.setParams`; new types `FilterRouteParams` and `FiltersToSearchParamsOptions`. (#94)
- `useUrlState` in `tempest-react-native-sdk/router` types a boolean default as `boolean` instead of its literal (new `UrlState<T>` type), so `useUrlState({ archived: false })` accepts `set({ archived: true })` without a cast. (#94)
- Tapping an `AIChat` suggestion now goes through the composer send path, so a rejected `onSend` reaches `onSendError` instead of becoming an unhandled rejection. (#95)
- `EditProfileModal` keeps the sheet open and shows an `ErrorText` ("Não foi possível salvar o perfil.") when `updateProfile` rejects, instead of an unhandled rejection with no feedback. (#95)
- `GoogleSignIn` routes an `onSuccess` that throws (or a prompt that throws) to `onError` instead of leaving an unhandled rejection. (#95)
- `ExternalLink` no longer drops the app `onPress`: it runs first, and `event.preventDefault()` there skips opening the in-app browser. (#95)
- `useCan` denies (with the error message as `reason`) when `control.can` throws synchronously, instead of the exception escaping the effect; the `allowed` JSDoc now says it is `false` while loading. (#95)
- `MediaStreamView` with `stream={null}` and no `fallback` renders nothing without loading `react-native-webrtc`, so it no longer throws in Expo Go before a call starts. (#95)
- A `Chat` quote without `senderName` shows (and announces) the neutral "Em resposta a uma mensagem" / "Replying to a message" instead of the internal message id. (#95)
- `createOSRMBackend` checks `response.ok` and rejects with the new `RoutingError` (exported from `tempest-react-native-sdk/geo`, with `status`, OSRM `code` and `cause`) for HTTP errors, missing routes and network failures, instead of a generic `Error` or a JSON parse error on an HTML error page. (#95)
- `LiveRouteMap` honors `animationMs` (default `600`): the vehicle glides between fixes with a cubic ease-out in geographic space and jumps with `animationMs={0}` or the OS reduce-motion setting, like the web SDK; the prop is no longer forwarded to the root `View`. (#95)

## [0.2.0] — 2026-12-20

### Added

- `RadarChart` and theme-aware `sequentialScale` / `divergingScale` / `scaleSteps` helpers in `tempest-react-native-sdk/charts`, matching the web SDK signatures while returning resolved hex colors for light and dark themes. (#75)
- `NotFoundPage` and `NotFoundPageProps` in `tempest-react-native-sdk/screens`, ready for Expo Router's `+not-found.tsx`, with configurable copy/icon, `showPath`, `homeHref` and history-aware back navigation. (#70)
- `ErrorPage` and `ErrorPageProps` in `tempest-react-native-sdk/screens`, compatible with `<ErrorBoundary fallback={ErrorPage} />`, supporting HTTP status variants (`HttpError`), hidden-by-default technical details with clipboard copy, and retry/home actions. (#71)
- `PermissionPage`, `usePermissionStatus` and `PermissionModuleUnavailableError` in `tempest-react-native-sdk/screens` for camera, microphone, location and notifications, with lazy optional Expo module loading, permanent-denial Settings shortcut and `AppState` re-check. (#72)
- `ForceUpdatePage`, `MaintenancePage` and `compareVersions` in `tempest-react-native-sdk/screens`, with store links by platform, optional OTA reload (`expo-updates`), version reading (`expo-application`), and Android back-button blocking when non-dismissible. (#73)
- `ProfilePage` and supporting types in `tempest-react-native-sdk/screens`, with avatar initials fallback, grouped action sections, edit handler and optional `ConfirmDialog` sign-out confirmation. (#74)
- `createTempestAuth`, `defaultParseTokens` and `InvalidAuthResponseError` in `tempest-react-native-sdk/auth`, persisting tokens in `createSecureStorage` (Keychain/Keystore) with fixes for `tempest-react-sdk#913` (logout awaits in-flight refresh before revoking) and `#914` (strict `access_token` validation and `parseUser` before committing session). (#76)
- `EdgeManifest`, `SUPPORTED_MANIFEST_SCHEMA`, `validateEdgeManifest`, `fetchEdgeManifest` and `loadEdgePackage` in `tempest-react-native-sdk/tabular`, with in-memory caching and automatic fallback from ONNX to compact when `onnxruntime-react-native` is unavailable. (#78)
- Data channel helpers on `createPeerMesh` in `tempest-react-native-sdk/webrtc`: `openDataChannel(peerId, label, init)` plus `onDataChannel` / `onDataMessage` callbacks and `WebRtcDataChannelLike` / `WebRtcDataChannelInit` / `WebRtcDataChannelEventLike` types. (#79)

### Fixed

- Sync the Android navigation bar style (`expo-navigation-bar`, optional peer) and root window background (`expo-system-ui`, optional peer) with the resolved theme in `AppProviders`, and paint the resolved background on the `TempestProvider` root view to prevent edge-to-edge navigation bar glitches on Redmi/MIUI/HyperOS devices. (#81)

## [0.1.0] — 2026-12-17

First public release.

### Added

- Core entry: semantic theme (`createTheme`, light/dark/system with persistence), cached styles (`useStyles`), `TempestProvider`, `AppProviders` for Expo Router, the user-preferences store and storage adapters.
- Domain subpaths (`tempest-react-native-sdk/<name>`) instead of a single namespace: `ui`, `hooks`, `animated`, `media`, `audio`, `camera`, `capture`, `geo`, `push`, `share`, `speech`, `imaging`, `offline`, `ws`, `http`, `auth`, `oauth`, `payments`, `telemetry`, `perf`, `screens`, `layouts`, `router`, `forms`, `charts`, `data`, `query`, `store`, `i18n`, `icons`, `logger`, `error-boundary`, `feature-flags`, `access`, `br`, `sse`, `utils`, `vision`, `tabular`, `webrtc`, `testing`, plus the platform entries `ios` and `android`.
- Components and hooks mirroring `tempest-react-sdk` on Android, iOS and web (see the parity table in the docs).
- Only the root and `/ui` peers are required; every other native module is an optional peer, needed only by the subpath that imports it.
- On-device ONNX inference: `Classifier`, `Detector` and `Segmenter` in `/vision`, `TabularPredictor` and `useTabularPredictor` in `/tabular`, over the optional peer `onnxruntime-react-native` (loaded lazily: without it the subpaths still bundle and throw `OrtRuntimeUnavailableError` on use).
- WebRTC calls in `/webrtc`: `createPeerMesh` (same API as the web SDK), `getUserMedia`, `enumerateMediaDevices`, `stopMediaStream`, `useUserMedia` and `MediaStreamView`, over the optional peer `react-native-webrtc` (loaded lazily: without it the subpath still bundles, its pure helpers keep working and capture/connection throw `WebRtcUnavailableError`; needs the `@config-plugins/react-native-webrtc` config plugin and a development build).
- `NativeSheet` in `tempest-react-native-sdk/ios`: the SwiftUI sheet (`@expo/ui` `BottomSheet`) with presentation detents (`medium`, `large`, `{ fraction }`, `{ height }`), controlled `selectedDetent`/`onDetentChange`, drag indicator, `fitToContents` and `dismissible`, with the root `BottomSheet` props (`visible`, `onClose`, `title`, `subtitle`, `headerRight`, `footer`).
- Jest preset (`preset: 'tempest-react-native-sdk'`) and testing helpers (`renderWithTempestProviders`, `createTempestWrapper`, `createMockHandlers`).
- ESM, CommonJS and TypeScript declaration builds.

[0.2.0]: https://github.com/mauriciobenjamin700/tempest-react-native-sdk/releases/tag/v0.2.0
[0.1.0]: https://github.com/mauriciobenjamin700/tempest-react-native-sdk/releases/tag/v0.1.0
