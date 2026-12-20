# Changelog

All notable changes to `tempest-react-native-sdk` are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- `createTempestAuth`, `defaultParseTokens` and `InvalidAuthResponseError` in `tempest-react-native-sdk/auth`, persisting tokens in `createSecureStorage` (Keychain/Keystore) with fixes for `tempest-react-sdk#913` (logout awaits in-flight refresh before revoking) and `#914` (strict `access_token` validation and `parseUser` before committing session). (#76)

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

[0.1.0]: https://github.com/mauriciobenjamin700/tempest-react-native-sdk/releases/tag/v0.1.0
