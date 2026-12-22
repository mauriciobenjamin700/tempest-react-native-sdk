# tempest-react-native-sdk

**App shell, design system and native adapters for Expo / React Native** — the
[`tempest-react-sdk`](https://github.com/mauriciobenjamin700/tempest-react-sdk) mirror for
**Android, iOS and web**, with the same API wherever the platform allows it. 📱

If you already use `tempest-react-sdk` on the web, you will feel at home: the same names
for components, hooks, HTTP client, query client, forms and theme, now running on top of
Expo SDK 58, Expo Router, React Native 0.88 and React 19.

## What's in the box

- **Semantic theme** light/dark/system, with `createTheme`, `useTheme` and `useStyles`
  (styles cached per theme).
- **Design system** in `tempest-react-native-sdk/ui`: `Button`, `Card`, `Input`,
  `ListTile`, `Toast` and more than a hundred other components.
- **Ready-made flows**: `AppTabs`, `ScreenLayout`, onboarding, settings screens.
- **Data**: typed HTTP client (`/http`), query client with cache and mutations (`/query`),
  forms with validation (`/forms`).
- **Real native APIs**: SwiftUI controls, Liquid Glass and haptics in `/ios`; Jetpack
  Compose and Material You in `/android`.
- **Testing**: `renderWithTempestProviders` in `/testing`.

## Quick install

=== "npm"

    ```bash
    npm install tempest-react-native-sdk
    npx expo install react-native-safe-area-context react-native-gesture-handler react-native-svg @react-native-async-storage/async-storage expo-router expo-localization expo-status-bar expo-image-picker expo-image expo-clipboard expo-web-browser @solar-icons/react-native
    ```

=== "bun"

    ```bash
    bun add tempest-react-native-sdk
    bunx expo install react-native-safe-area-context react-native-gesture-handler react-native-svg @react-native-async-storage/async-storage expo-router expo-localization expo-status-bar expo-image-picker expo-image expo-clipboard expo-web-browser @solar-icons/react-native
    ```

The details (optional peers, TypeScript) are in [Installation](installation.md).

## One package, many subpaths

The package root is small on purpose: only theme, providers, preferences and storage.
Everything else lives in domain **subpaths**:

```tsx title="src/app/index.tsx"
import { Text } from 'react-native';

import { useTheme } from 'tempest-react-native-sdk';
import { ScreenLayout } from 'tempest-react-native-sdk/layouts';
import { Button, Card } from 'tempest-react-native-sdk/ui';

export default function Home() {
  const theme = useTheme();

  return (
    <ScreenLayout>
      <Card>
        <Text style={{ color: theme.colors.text }}>Hello, Tempest!</Text>
        <Button label="Get started" onPress={() => {}} />
      </Card>
    </ScreenLayout>
  );
}
```

Each subpath only requires the native dependencies it uses itself, and Metro only bundles
what you import. The why is in [Subpaths and peer dependencies](advanced/subpaths.md).

!!! tip "Where to start"
    Follow the [Tutorial - User Guide](tutorial/index.md): in eight short pages you build
    a complete to-do app, with theme, tabs, remote data, a form, saved preferences and
    platform-specific APIs. 🚀

## Links

- [Components](components/inputs.md): one guide per category, from data entry to app screens
- [Modules](modules/http.md): one guide per subpath, from `/http` to `/vision`
- [Reference of every subpath](reference/subpaths.md)
- [Parity matrix with `tempest-react-sdk`](parity.md)
- [Source on GitHub](https://github.com/mauriciobenjamin700/tempest-react-native-sdk)
- [Package on npm](https://www.npmjs.com/package/tempest-react-native-sdk)

MIT License · Mauricio Benjamin
