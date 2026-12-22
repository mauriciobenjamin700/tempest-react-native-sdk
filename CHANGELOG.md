# Changelog

All notable changes to `tempest-react-native-sdk` are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- `formatDurationMs(value, { locale, maxUnit, decimals, fallback })` with `DurationMaxUnit` and `FormatDurationMsOptions` in `tempest-react-native-sdk/perf`, using cached `Intl.NumberFormat` and unit promotion on the printed value, plus `formatPercent(value, { locale })` in `tempest-react-native-sdk/utils`. (#88)
- `StatusPage`, `StatusPageProps` and `StatusPageTone` in `tempest-react-native-sdk/screens` as the shared shell for `NotFoundPage`, `ErrorPage`, `ForceUpdatePage` and `MaintenancePage`. (#85)
- `xAxisFormatter`, `tooltipLabelFormatter`, `referenceLines` (extending the Y domain) and `seriesStyle` on cartesian charts (`AreaChart`, `BarChart`, `LineChart`), plus `loading` and `emptyState` states across all five charts (`Area`, `Bar`, `Line`, `Pie`, `Radar`) in `tempest-react-native-sdk/charts`, with `tempest.charts.*` i18n keys. (#89)
- `DateRangePicker` presets (`presets`, `preset`, `RELATIVE_RANGE_PRESETS`, `PRESET_LABEL_KEYS`, `resolveDateRangePreset`), `onChange(range, { preset })` detail argument, `withTime` hour/minute controls localized via `Intl`, and `tempest.dateRange.*` i18n keys in `tempest-react-native-sdk/ui`. (#86)
- Expandable rows (`renderExpanded`, controlled `expandedKeys` + `onExpandedChange` union `DataListExpandProps`) and declarative `formatCell(value, format, locale)` helper in `tempest-react-native-sdk/ui` (`DataList`), with `tempest.dataTable.details` / `tempest.dataTable.expandRow` i18n keys. (#87)
- `LiveRouteMap` and `LiveRouteMapLegend` (with road snapping, pan gesture via `react-native-gesture-handler`, marker panels, stale/visited/badge/emphasis states, scale bar and ETA announcements) in `tempest-react-native-sdk/geo`. (#77)

### Fixed

- `validateCNPJ`, `formatCNPJ`, `unmask` and `CNPJInput` in `tempest-react-native-sdk/forms` accept the alphanumeric CNPJ (IN RFB 2.229/2024, e.g. `12.ABC.345/01DE-35`), case-insensitively, keeping letters upper-cased in the mask; `CNPJInput` now opens the text keyboard with `autoCapitalize="characters"`. Numeric CNPJs validate as before. (#94)
- `formState.isValid` no longer starts `true`: like react-hook-form, the form is validated silently (no error shown) on mount and after every value change, so `disabled={!isValid}` keeps an empty required form from being sent. (#94)
- `useFormContext()` is typed `UseFormReturn<T> | null`, matching what it returns outside a `FormProvider`; callers that relied on the non-null type now have to handle `null`. (#94)
- `zodResolver` with `criteriaMode: 'all'` keeps the first issue as `type`/`message` and lists every issue of the field in the new `FieldError.types` (`MultipleFieldErrors`, exported from `tempest-react-native-sdk/forms`), instead of overwriting the error with the last issue. (#94)
- `zodResolver` files a schema-level issue (empty path) under `errors.root`, the key `setError('root', ...)` writes, instead of `errors._root`; `validateForm` keeps `_root` (web SDK parity). (#94)
- `useViaCEP` clears `data` when `lookup` rejects an invalid CEP, instead of keeping the previous address next to the error. (#94)
- `tempest-react-native-sdk/forms` also exports `formatCPF`, `formatPhone` and `FormatPhoneOptions` (the same functions as `/utils`), so every form mask is importable from one entry. (#94)
- `reverseGeocode(coord, { uf })` in `tempest-react-native-sdk/br` falls back to the nearest municipality of that `uf` when the point is inside none of its polygons, instead of a nationwide search that could answer with another state. (#94)
- `PixCheckout` in `tempest-react-native-sdk/payments` draws the QR on the device from `br_code` with `QRCode` when the charge has no well-formed `qr_code_base64` (OpenPix), like the web SDK, instead of showing only the copia-e-cola line. (#94)
- `filtersFromSearchParams` in `tempest-react-native-sdk/ui` also reads the Expo Router params object (`useLocalSearchParams()`, a repeated param as an array), and `filtersToSearchParams(filters, { format: 'object' })` returns one for `router.setParams`; new types `FilterRouteParams` and `FiltersToSearchParamsOptions`. (#94)
- `useUrlState` in `tempest-react-native-sdk/router` types a boolean default as `boolean` instead of its literal (new `UrlState<T>` type), so `useUrlState({ archived: false })` accepts `set({ archived: true })` without a cast. (#94)

### Deprecated

- `formatCpf` in `tempest-react-native-sdk/utils` is now an alias of `formatCPF` (identical output); use `formatCPF`. (#94)
- `LineChartProps.stack` is deprecated (kept optional for backwards compatibility within 0.x, matching the web SDK where `LineChart` ignores `stack`). (#89)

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
