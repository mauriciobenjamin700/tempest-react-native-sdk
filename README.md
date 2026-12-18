# Tempest React Native SDK

Monorepo of **`tempest-react-native-sdk`** — app shell, design system and native adapters for Expo apps, mirroring [`tempest-react-sdk`](https://github.com/mauriciobenjamin700/tempest-react-sdk) on Android, iOS and web — and of its showcase app.

Built with Expo SDK 58, Expo Router, React 19 (React Compiler), React Native 0.88 and strict TypeScript.

📖 Documentation: [Português](https://mauriciobenjamin700.github.io/tempest-react-native-sdk/) · [English](https://mauriciobenjamin700.github.io/tempest-react-native-sdk/en/) · npm: [`tempest-react-native-sdk`](https://www.npmjs.com/package/tempest-react-native-sdk) (install and subpaths in [its README](packages/tempest-react-native-sdk/README.md))

```text
packages/tempest-react-native-sdk/   # the published package (src/, jest-preset.js, built to lib/)
apps/showcase/                       # Expo Router app with the live component catalog
scripts/                             # build, parity, platform, package and boundary checks
docs/                                # MkDocs site (PT-BR + EN-US)
```

---

## Quick Start

```bash
npm install
npm start            # showcase (Expo dev server); also: npm run web | android | ios
```

The showcase imports the SDK from source (`tsconfig` paths in `apps/showcase`), so SDK edits hot-reload without a build.

```bash
npm test                     # Jest: SDK package, showcase and scripts
npm run typecheck            # tsc --noEmit in every workspace
npm run lint                 # ESLint
npm run build                # SDK → packages/tempest-react-native-sdk/lib (ESM, CJS, d.ts)
npm run check:package        # exports and peers match each subpath's import graph
npm run check:sdk-boundary   # the SDK never imports the showcase
npm run check:component-size # <= 150 lines per component index.tsx
npm run check:platform       # ios/android code stays behind its own entry
npm run check:parity         # parity with tempest-react-sdk (docs/parity.md)
```

Release steps live in the `Makefile` (`make help`).

---

## iOS Without a Mac, an iPhone, or an Apple ID

iOS **simulator** builds are unsigned, so they need no Apple Developer account and no local Xcode. EAS Build compiles them on a macOS machine in the cloud, using the `simulator` profile in [`apps/showcase/eas.json`](./apps/showcase/eas.json):

```bash
npx eas-cli@latest login   # free Expo account (not an Apple ID)
npx eas-cli@latest init    # only on a fork: links the project to your EAS account (commit the app.json change)
npm run build:ios:simulator
```

The build page on expo.dev lets you download the result: a `.tar.gz` archive (about 40 MB) holding the simulator bundle `TempestSDK.app` (about 130 MB extracted). You can run it in two ways:

- **In the browser, without a Mac:** upload the `.zip` or `.tar.gz` archive directly (without extracting it) to [Appetize.io](https://appetize.io), which runs iOS simulators in the cloud (the free plan has a limited number of minutes per month).
- **On a Mac with Xcode:** `npx eas-cli@latest build:run -p ios --latest` installs the latest build on the simulator.
- **Automated, with screenshots:** the [Maestro](https://maestro.dev) flows in [`apps/showcase/.maestro/`](./apps/showcase/.maestro) open every catalog demo and the iOS-only demo. [Test iOS from Windows](https://mauriciobenjamin700.github.io/tempest-react-native-sdk/en/advanced/ios-from-windows/) compares the free ways to run them (Appetize, Revyl, GitHub Actions on a public repository). `npm run build:android:emulator` builds an `.apk` from the same `simulator` profile, so the flows that are not iOS-only can be rehearsed on an Android emulator first.

> [!NOTE]
> A simulator build **cannot** be installed on a physical iPhone, and it cannot be sent to TestFlight or the App Store. Device builds have to be signed, which requires an Apple Developer Program membership. With one, `npx eas-cli@latest build -p ios --profile production` and `npx eas-cli@latest submit` still run entirely in the cloud, with no Mac needed. The free EAS plan limits the number of builds per month.

---

## Android Emulator from WSL2 (No Linux SDK)

Developing inside WSL2? Use the Android Studio emulator already installed on Windows: the Linux `adb` client talks to the Windows adb server, the emulator runs natively on Windows, and Metro stays in WSL. The only Linux dependency is `sudo apt install adb`; WSL must use `networkingMode=mirrored`.

```bash
npm run wsl:android -- install   # adb/emulator shims + bridge ANDROID_HOME
export ANDROID_HOME="$HOME/.local/share/android-wsl/sdk"
android-wsl up Pixel_7_Pro       # boots the Windows AVD and waits for it
npx expo start --android         # no --localhost: the device reaches Metro via LAN IP
```

Full guide, limits, and troubleshooting (PT-BR): [`docs/wsl-android-emulator.md`](docs/wsl-android-emulator.md).

## Architecture

```text
packages/tempest-react-native-sdk/src/
├── sdk/            # One file per public entry: index.ts (root) + <subpath>.ts
├── styles/         # Tokens + createTheme
├── storage/        # StorageAdapter (AsyncStorage, in-memory, typed keys)
├── store/          # UserPreferencesProvider (theme, onboarding, profile)
├── core/providers/ # TempestProvider & AppProviders (Expo Router)
├── layouts/        # ScreenLayout, AppTabs, BootScreen
├── services/       # Adapters and clients by domain (http, auth, camera, push, vision…)
├── shared/         # components/ (ui, charts, media…), hooks/, utils/
├── features/       # Ready screens: onboarding, home, settings
├── ios/ android/   # Platform-only code, reachable only through sdk/ios.ts and sdk/android.ts
└── types/
```

Each subpath entry imports from the module that defines a symbol, never from a barrel, so an entry only reaches the native modules it uses. `npm run check:package` walks those import graphs and keeps `package.json` honest: every entry is in `exports`, every package an entry reaches is a peer, and only what the root and `/ui` reach is required.

---

## Platform Contract

| Import | Source | When |
| --- | --- | --- |
| `tempest-react-native-sdk` and its domain subpaths | `src/sdk/*.ts` | Same API on Android, iOS and web. Visual differences stay internal (`index.ios.tsx` / `index.android.tsx`). |
| `tempest-react-native-sdk/ios` | `src/sdk/ios.ts` → `src/ios/` | Only exists, or only exists faithfully, on iOS: SwiftUI controls via `@expo/ui`, Liquid Glass, SF Symbols, iOS haptics. |
| `tempest-react-native-sdk/android` | `src/sdk/android.ts` → `src/android/` | Only exists, or only exists faithfully, on Android: Jetpack Compose controls, Material You. |

Rules, enforced by `npm run check:platform`:

- Only files inside `src/ios/` and the `src/sdk/ios.ts` entry may import `src/ios`; the same holds for `src/android/` and `src/sdk/android.ts`.
- No other subpath entry imports `src/sdk/ios.ts` or `src/sdk/android.ts`; inside the package only tests do.
- A platform component rendered on the wrong platform throws a clear `Error` in development (`__DEV__`) and renders `null` in production. Guard the call site:

```tsx
import { Platform } from 'react-native';
import { DatePicker } from 'tempest-react-native-sdk/ios';

{Platform.OS === 'ios' ? <DatePicker value={date} onChange={setDate} /> : <FallbackField />}
```

---

## License

[MIT](LICENSE)
