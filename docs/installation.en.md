# Installation

On this page you install the package and the required native dependencies, and learn how
the optional ones work. It takes two minutes. ⏱️

## Requirements

- An **Expo SDK 58** app (React Native 0.88, React 19). Don't have one yet? Create it with
  `npx create-expo-app@latest my-app`.
- **Expo Router** for navigation (the default Expo template already ships it).

## Install the package

=== "npm"

    ```bash
    npm install tempest-react-native-sdk
    ```

=== "bun"

    ```bash
    bun add tempest-react-native-sdk
    ```

=== "yarn"

    ```bash
    yarn add tempest-react-native-sdk
    ```

## Install the required peer dependencies

The SDK does not ship its own copies of `react`, `react-native` or the Expo native
modules: it uses the ones from your app (they are *peer dependencies*). The required ones
are those used by the package root:

```bash
npx expo install react-native-safe-area-context react-native-gesture-handler react-native-svg @react-native-async-storage/async-storage expo-router expo-localization expo-status-bar expo-image-picker expo-image expo-clipboard expo-web-browser @solar-icons/react-native
```

`react`, `react-native` and `expo` are already in your app. The design system (`/ui`), the
utility hooks (`/hooks`), layouts, forms and the query client work with just these.

!!! tip "Always `npx expo install`"
    Use `npx expo install` instead of `npm install` for native modules: it picks the
    version that matches your Expo SDK. In Bun projects, `bunx expo install`.

## Optional peer dependencies

Each subpath only needs the native dependencies it uses itself. When you import one of
the subpaths below, also install the packages in the second column:

--8<-- "docs/_generated/peers.en.md"

Subpaths missing from the table (`/ui`, `/layouts`, `/forms`, `/query`, `/router`,
`/charts`, `/i18n`, ...) need nothing besides the required peers.

For example, to use the players and file upload from `/media`:

```bash
npx expo install expo-audio expo-document-picker expo-image-manipulator expo-video
```

!!! warning "Forgot a peer?"
    Metro resolves imports while building the bundle. If a subpath you import uses a
    package that is not installed, the bundle fails with
    `Unable to resolve module <package>`. The fix is just `npx expo install <package>`.

??? info "What about `react-dom`?"
    `react-dom` is also an optional peer, used only by the **web** build (the pickers'
    portal). Expo apps that run on the web already have it installed alongside
    `react-native-web`.

!!! note "Native modules and Expo Go"
    Expo Go only includes its bundled native modules. If a peer you installed is not in
    the Expo Go for your SDK version, the app needs a *development build*
    (`npx expo run:android|ios` or `npx eas-cli@latest build --profile development`).

### Calls with `/webrtc`

Camera and microphone capture (`getUserMedia`, `useUserMedia`), `MediaStreamView` and the
connection mesh (`createPeerMesh`) run on `react-native-webrtc`. It is an optional peer
**loaded on demand**: apps that only use the pure helpers of `/webrtc` (`tuneOpus`,
`setSenderBitrate`, `createLinkStatsSampler`, `scaleForRoom`) do not need it, and the
bundle builds without it. Making calls takes three steps:

1. Install the binding and its config plugin:

    ```bash
    npx expo install react-native-webrtc @config-plugins/react-native-webrtc
    ```

2. Register the plugin in `app.json` (it declares the camera and microphone permissions
   on Android and iOS):

    ```json
    {
      "expo": {
        "plugins": ["@config-plugins/react-native-webrtc"]
      }
    }
    ```

3. Make a *development build* (`npx expo run:android|ios` or
   `npx eas-cli@latest build --profile development`). Expo Go does not include this module.

Without the package, capturing or connecting throws `WebRtcUnavailableError` with these
same steps in its message, and `useUserMedia` reports `error.kind === "unsupported"`. Use
`isWebRtcAvailable()` to hide the call button instead of showing the error.

```tsx
import { createPeerMesh, isWebRtcAvailable, MediaStreamView, useUserMedia } from 'tempest-react-native-sdk/webrtc';
```

## TypeScript

Types ship with the package (`lib/typescript`), one per subpath. There is no `@types/...`
to install. Expo's default `tsconfig.json` (`"extends": "expo/tsconfig.base"`) already uses
`"moduleResolution": "bundler"`, which understands the package `exports` field, so
`import { Button } from 'tempest-react-native-sdk/ui'` is typed with no extra setup.

## Recap

- `npm install tempest-react-native-sdk` + `npx expo install` of the required peers.
- Each subpath lists its optional peers; install only those of the subpaths you import.
- Types included, no setup.

Next step: [First app](tutorial/index.md). 👉
