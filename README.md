# Tempest React Native SDK

A modular **App Shell + Design System + Native Adapters SDK** built with Expo SDK 58, Expo Router, React 19 (React Compiler), React Native 0.88, and strict TypeScript.

Tempest SDK ships with:
- **Extensible Semantic Theme & Cached Styles** (`createTheme`, `useStyles` backed by `WeakMap`, light/dark/system persistence)
- **Clean UI Primitives (`ui/`) & Isolated Composites** (`ModalSheet`, `CameraPreview`)
- **Hybrid Camera Architecture** (`CameraAdapter` + `useCamera()` for native capture/library + embedded `CameraPreview` with lifecycle & QR/barcode scanning)
- **Ready-to-use App Flows** (hydrated 3-step `OnboardingScreen`, `HomeShellScreen`, `SettingsShellScreen`, data-driven `AppTabs`)
- **Live shadcn-style Component Showcase** responsive across Web, Tablet, and Mobile (`Overview`, `Components`, `Flows`, `Settings`)

---

## Quick Start

```bash
npm install
npx expo start
```

Run verification scripts:

```bash
npm test                     # Jest unit & component test suites
npm run typecheck            # Strict TypeScript check (tsc --noEmit)
npm run check:sdk-boundary   # Ensures SDK layers stay 100% domain-agnostic
npm run check:component-size # Enforces <= 150 lines per component index.tsx
```

---

## Architecture

```text
src/
├── sdk/                  # Single unified public API (@/sdk)
├── styles/               # Tokens (Palette, Spacing, Radius, Typography, Shadows) + createTheme
├── storage/              # StorageAdapter (Expo AsyncStorage + in-memory + typed createStorageKey)
├── store/                # UserPreferencesProvider (hydrated theme, onboarding, profile)
├── services/camera/      # CameraAdapter (expo-image-picker lazy adapter + deterministic mock adapter)
├── core/providers/       # TempestProvider (router-agnostic) & AppProviders (Expo Router bridge)
├── layouts/              # ScreenLayout & data-driven AppTabs (native floating pill + web header)
├── shared/
│   ├── components/
│   │   ├── ui/           # Pure, stateless/lightweight primitives (Button, Card, Input, Label, ListRow, ...)
│   │   ├── ModalSheet/   # Composite overlay (animated bottom sheet with pan gesture & backdrop)
│   │   └── CameraPreview/# Composite embedded native camera with AppState lifecycle & permission gates
│   ├── hooks/            # useTheme, useThemeMode, useStyles, useCamera, useColorScheme
│   └── utils/            # Brazilian masks (onlyDigits, formatCpf, formatPhoneBR) + hardened HttpClient
├── features/
│   ├── onboarding/       # Configurable 3-step OnboardingScreen, OnboardingSlide, StepIndicator
│   ├── home/             # HomeShellScreen & QuickActionCard
│   ├── settings/         # SettingsShellScreen, UserProfileCard, EditProfileModal
│   └── showcase/         # Interactive shadcn-style catalog (desktop sidebar + mobile detail routes)
└── app/                  # Thin Expo Router routes & hydrated first-run onboarding gate
```

### `ui/` Primitives vs Composites

- **`src/shared/components/ui/`** contains pure, lightweight design-system primitives (`Avatar`, `Badge`, `Button`, `Card`, `Collapsible`, `Divider`, `EmptyState`, `ExternalLink`, `Input`, `Label`, `ListRow`, `ListSection`, `SegmentedControl`, `ThemedText`, `ThemedView`). Primitives never couple to a specific icon library—they accept `ReactNode` slots (`leftIcon`, `leftSlot`, `rightSlot`, `icon`).
- **Composites** live outside `ui/` (`ModalSheet`, `CameraPreview`) because they coordinate gestures, native modals, permissions, or `AppState` lifecycles.

### Hybrid Camera Adapter Pattern

Consumer screens never import `expo-image-picker` or `expo-camera` directly:

1. **One-shot capture & gallery picking (`useCamera`)**:
   - Powered by an injectable `CameraAdapter` provided via `<TempestProvider camera={...}>`.
   - Defaults lazily to `createExpoImagePickerAdapter()` (never crashes on Web/Jest when native modules are absent).
   - Inject `createMockCameraAdapter()` in tests, Storybook, or emulators for deterministic permission and capture flows.
2. **Live embedded camera & QR/barcode scanning (`<CameraPreview />`)**:
   - Lazily loads `expo-camera`, manages permission prompts (`undetermined`, `denied`, `blocked` -> `Linking.openSettings()`), and binds camera mounting to both `active` prop and `AppState === 'active'` so Android/iOS never lock the camera on background switches.

---

## Consuming `@/sdk`

Import everything from the single public entrypoint `@/sdk`:

```tsx
import {
  Button,
  CameraPreview,
  createMemoryStorage,
  createMockCameraAdapter,
  createTheme,
  HomeShellScreen,
  OnboardingScreen,
  SettingsShellScreen,
  TempestProvider,
  useCamera,
  useStyles,
  useUserPreferences,
} from '@/sdk';
```

### 1. Wrap Your App with `TempestProvider`

```tsx
import { TempestProvider, createExpoStorage } from '@/sdk';

export function AppRoot({ children }: { children: React.ReactNode }) {
  return (
    <TempestProvider
      storage={createExpoStorage()}
      initialThemePreference="system"
      themeOverrides={{
        light: { colors: { accent: '#2563EB' } },
        dark: { colors: { accent: '#60A5FA' } },
      }}
      defaultProfile={{ displayName: 'Alex Rivera', email: 'alex@tempest.dev' }}>
      {children}
    </TempestProvider>
  );
}
```

### 2. Hydrated First-Run Gate (Zero Route Flash)

```tsx
import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { useUserPreferences } from '@/sdk';

export function RootNavigator() {
  const router = useRouter();
  const segments = useSegments();
  const { isHydrated, hasCompletedOnboarding } = useUserPreferences();

  useEffect(() => {
    if (isHydrated && !hasCompletedOnboarding && segments[0] !== 'onboarding') {
      router.replace('/onboarding');
    }
  }, [hasCompletedOnboarding, isHydrated, router, segments]);

  if (!isHydrated) return null;

  return <Stack screenOptions={{ headerShown: false }} />;
}
```

### 3. Hybrid Camera Usage

```tsx
import { Button, CameraPreview, useCamera } from '@/sdk';

export function DocumentCapture() {
  const { capturePhoto, status, lastCapture } = useCamera();

  return (
    <>
      <Button label={`Capture (${status})`} onPress={() => void capturePhoto()} />
      <CameraPreview
        active
        enableBarcodeScanner
        onBarcodeScanned={({ data }) => console.log('Scanned:', data)}
      />
    </>
  );
}
```

### 4. Cached Themed Styles (`useStyles`)

```tsx
import { StyleSheet, View } from 'react-native';
import { ThemedText, useStyles, type AppTheme } from '@/sdk';

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    box: {
      padding: theme.spacing.lg,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
  });

export function InfoBox() {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.box}>
      <ThemedText type="heading">Cached per AppTheme instance</ThemedText>
    </View>
  );
}
```

---

## Quality Guardrails

- **SDK Boundary Check (`npm run check:sdk-boundary`)**: Scans `src/{styles,storage,store,core,layouts,shared,services,sdk}` and fails if any file imports app routes (`@/app`) or domain-specific consumer features.
- **Component Size Check (`npm run check:component-size`)**: Enforces a hard ceiling of **150 lines** for every component and screen `index.tsx` / `index.web.tsx`, keeping components modular and readable.
- **Parity Check (`npm run check:parity`)**: Compares the public surface of `tempest-react-sdk` (path via `TEMPEST_REACT_SDK_DIR`, default `../tempest-react-sdk`; `--check` skips only when the env var is unset and the sibling checkout is absent) with `src/sdk/index.ts` and `scripts/parity-status.json`, failing when `TEMPEST_REACT_SDK_DIR` is invalid, a web component/hook/module has no status, or [`docs/parity.md`](docs/parity.md) is missing or out of date; `npm run parity:write` regenerates `docs/parity.md`.
- **Monorepo Readiness**: Because `src/sdk/index.ts` and all SDK layers are strictly decoupled from `src/app/` and showcase features, extracting the SDK into `packages/tempest-sdk` (with `peerDependencies` for React/React Native/Expo packages) + `apps/showcase` requires zero refactoring of internal imports.
