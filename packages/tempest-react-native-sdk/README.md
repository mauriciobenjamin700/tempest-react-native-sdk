# tempest-react-native-sdk

App shell, design system and native adapters for **Expo** apps — the React Native counterpart of [`tempest-react-sdk`](https://github.com/mauriciobenjamin700/tempest-react-sdk), with the same component names and APIs where the platform allows.

Built for Expo SDK 58, React Native 0.88, React 19 and Expo Router, in strict TypeScript. Runs on Android, iOS and web.

📖 Documentation: [Português](https://mauriciobenjamin700.github.io/tempest-react-native-sdk/) · [English](https://mauriciobenjamin700.github.io/tempest-react-native-sdk/en/)

## Install

```bash
npx expo install tempest-react-native-sdk \
  @react-native-async-storage/async-storage @solar-icons/react-native \
  expo-clipboard expo-image expo-image-picker expo-localization expo-router \
  expo-status-bar expo-web-browser react-native-gesture-handler \
  react-native-safe-area-context react-native-svg
```

Those are the **required** peers: the root entry and `/ui` reach them. Every other native module is an **optional** peer, needed only by the subpath that uses it (table below). Metro bundles everything an imported entry reaches, so install the peers of each subpath you import.

## Use

```tsx
import { TempestProvider, useTheme } from 'tempest-react-native-sdk';
import { Button, Card, ListTile } from 'tempest-react-native-sdk/ui';
import { useDebounce } from 'tempest-react-native-sdk/hooks';

function Home() {
  const { colors } = useTheme();
  return (
    <Card>
      <ListTile title="Hello" subtitle="from Tempest" />
      <Button label="Continue" onPress={() => {}} />
    </Card>
  );
}

export default function App() {
  return (
    <TempestProvider>
      <Home />
    </TempestProvider>
  );
}
```

`TempestProvider` mounts the gesture root, safe-area context, persisted preferences and the light/dark/system theme. With Expo Router, `AppProviders` wraps it for `app/_layout.tsx`.

## Subpaths

The root exports the core (theme, styles, providers, preferences store, storage). Everything else lives in a subpath:

| Subpath | Contents | Optional peers it needs |
| --- | --- | --- |
| `/ui` | Buttons, inputs, cards, lists, dialogs, tables, chat, markdown… | — |
| `/hooks` | Generic hooks (`useDebounce`, `useToggle`, `useMediaQuery`…) | — |
| `/animated` | `BottomSheet`, `Reveal` | `react-native-reanimated`, `react-native-worklets` |
| `/media` | `AudioPlayer`, `AudioRecorder`, `VideoPlayer`, `FileUpload`, `ImageCropper`, `ShareActions`, `ShareButton` | `expo-audio`, `expo-video`, `expo-document-picker`, `expo-image-manipulator` |
| `/audio` | `useAudio`, `useMicrophone`, `useAudioRecorder` | `expo-audio` |
| `/camera` | `CameraPreview`, `BarcodeScanner`, `useMediaPermission` | `expo-camera` |
| `/capture` | Barcode format helpers | `expo-camera` |
| `/geo` | `useGeolocation`, `usePositionTracker`, maps | `expo-location` |
| `/push` | `usePushSubscription`, `usePushNotificationListeners` | `expo-notifications` |
| `/share` | `useShare`, `useClipboard` | `expo-sharing` |
| `/speech` | `useTextToSpeech` | `expo-speech` |
| `/imaging` | `useImageProcessing`, `useImagePreview` | `expo-image-manipulator` |
| `/offline` | `useOnline`, `useOfflineSync`, `OfflineIndicator` | `expo-network` |
| `/ws` | `useWebSocket` | `expo-network` |
| `/http` | `createApiClient`, API errors, idempotency | `expo-crypto` |
| `/auth` | `AuthGuard`, JWT helpers, token storage | `expo-secure-store` |
| `/oauth` | OAuth/PKCE, `GoogleSignIn` | `expo-auth-session`, `expo-crypto` |
| `/payments` | `PixCheckout` | — |
| `/telemetry` | Telemetry client | `expo-crypto`, `expo-device`, `expo-network` |
| `/perf` | Performance marks | `expo-device` |
| `/screens` | Onboarding, home, settings, `NotFoundPage`, `ErrorPage`, `PermissionPage`, `PermissionPrompt` / `usePermissionPrompt`, `ForceUpdatePage`, `MaintenancePage`, `ProfilePage` | `expo-application`, `expo-audio`, `expo-camera`, `expo-constants`, `expo-location`, `expo-notifications`, `expo-updates`, `react-native-reanimated`, `react-native-worklets` |
| `/ios` | iOS-only (SwiftUI controls, `NativeSheet` with detents, Liquid Glass, SF Symbols, haptics) | `@expo/ui`, `expo-glass-effect`, `expo-symbols`, `expo-haptics` |
| `/android` | Android-only (Jetpack Compose) | `@expo/ui` |
| `/vision` | `Classifier`, `Detector`, `Segmenter`, pre/post-processing (on-device ONNX) | `onnxruntime-react-native` (inference only) |
| `/tabular` | `TabularPredictor`, `useTabularPredictor`, `CompactPredictor`, `loadEdgePackage` | `onnxruntime-react-native` (ONNX models only) |
| `/webrtc` | `createPeerMesh` (with data channels), `getUserMedia`, `useUserMedia`, `MediaStreamView`, Opus/bitrate/link-stats helpers | `react-native-webrtc` + config plugin `@config-plugins/react-native-webrtc` (capture and connections only) |
| `/testing` | `renderWithTempestProviders`, mock handlers | `@testing-library/react-native` |
| `/access`, `/br`, `/charts`, `/data`, `/error-boundary`, `/feature-flags`, `/forms`, `/i18n`, `/icons`, `/layouts`, `/logger`, `/query`, `/router`, `/sse`, `/store`, `/utils` | Pure JS or required peers only (`/charts` includes `RadarChart` and `sequentialScale`/`divergingScale`) | — |

The root entry also reads optional peers `expo-navigation-bar` and `expo-system-ui` lazily in `AppProviders` to sync Android edge-to-edge navigation bar icons and the root window background with the active theme.

Native modules outside Expo Go (for example `@expo/ui`) need a [development build](https://docs.expo.dev/develop/development-builds/introduction/).

## Testing with Jest

```js
// jest.config.js
module.exports = { preset: 'tempest-react-native-sdk' };
```

The preset is `jest-expo` plus what the SDK's icon set needs under Jest. Render with the providers:

```tsx
import { renderWithTempestProviders } from 'tempest-react-native-sdk/testing';

await renderWithTempestProviders(<Home />);
```

## License

MIT
