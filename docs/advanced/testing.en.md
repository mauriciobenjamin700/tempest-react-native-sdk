# Testing with Jest

Components that use `useTheme`, `useStyles` or `useUserPreferences` need the SDK providers
to render. In tests you don't want real AsyncStorage or a real camera. The
`tempest-react-native-sdk/testing` subpath solves that, and the package ships a ready-made
Jest preset. 🧪

## Install

```bash
npx expo install jest jest-expo @types/jest @testing-library/react-native -- --save-dev
```

`@testing-library/react-native` is the optional peer of `/testing`, and `jest-expo` is the
base of the SDK preset.

## Configure the preset

Create `jest.config.js` at the app root:

```js title="jest.config.js"
module.exports = {
  preset: 'tempest-react-native-sdk',
};
```

And the script in `package.json`:

```json title="package.json (excerpt)"
{
  "scripts": {
    "test": "jest"
  }
}
```

The preset is `jest-expo` plus what the SDK additionally needs: `@solar-icons/react-native`
icons are only published as ES modules, so the preset maps each icon to its `.mjs` file
and transforms it with the same Babel as `jest-expo`.

!!! note "No `transformIgnorePatterns` for the SDK"
    The package publishes CommonJS under the `require` condition of `exports`, which is
    the one Jest uses. You don't need to allow `tempest-react-native-sdk` in
    `transformIgnorePatterns`.

## A component to test

```tsx title="src/components/Greeting.tsx"
import { Text } from 'react-native';

import { useTheme, useUserPreferences } from 'tempest-react-native-sdk';

export function Greeting() {
  const theme = useTheme();
  const { userProfile } = useUserPreferences();

  return <Text style={{ color: theme.colors.text }}>{`Hello, ${userProfile.displayName}!`}</Text>;
}
```

## The test

```tsx title="src/components/__tests__/Greeting.test.tsx"
import { screen } from '@testing-library/react-native';

import { createMemoryStorage, STORAGE_KEYS } from 'tempest-react-native-sdk';
import { renderWithTempestProviders } from 'tempest-react-native-sdk/testing';

import { Greeting } from '../Greeting';

test('shows the default profile', async () => {
  renderWithTempestProviders(<Greeting />, {
    providers: { defaultProfile: { displayName: 'Ana' } },
  });

  expect(await screen.findByText('Hello, Ana!')).toBeTruthy();
});

test('reads the profile saved in storage', async () => {
  const storage = createMemoryStorage({
    [STORAGE_KEYS.userProfile]: JSON.stringify({ displayName: 'Bia' }),
  });

  renderWithTempestProviders(<Greeting />, { providers: { storage } });

  expect(await screen.findByText('Hello, Bia!')).toBeTruthy();
});
```

Piece by piece:

`renderWithTempestProviders(ui, options)`
:   Testing Library's `render`, already inside a test `TempestProvider`: in-memory storage
    (`createMemoryStorage()`), a mock camera adapter and fixed safe area metrics
    (`TEST_SAFE_AREA_METRICS`, a 390 × 844 screen with no insets).

`providers`
:   Any `TempestProvider` prop: `storage`, `defaultProfile`, `initialThemePreference`,
    `themeOverrides`, `camera`.

`createMemoryStorage(entries)`
:   Starts the test with "saved" data. `STORAGE_KEYS` holds the keys the SDK uses.

`findByText`
:   Preferences are read asynchronously; `findBy*` waits for hydration.

## Query client and toasts in tests

The test wrapper only mounts `TempestProvider`. If the screen uses `useQuery` or
`useToast`, add those providers through the `wrapper` option. An app helper keeps it in one
place:

```tsx title="src/test-utils.tsx"
import type { ReactElement, ReactNode } from 'react';

import { QueryProvider } from 'tempest-react-native-sdk/query';
import { renderWithTempestProviders } from 'tempest-react-native-sdk/testing';
import { ToastProvider } from 'tempest-react-native-sdk/ui';

function AppTestProviders({ children }: { children: ReactNode }) {
  return (
    <QueryProvider defaultOptions={{ queries: { retry: false } }}>
      <ToastProvider>{children}</ToastProvider>
    </QueryProvider>
  );
}

export function renderApp(ui: ReactElement) {
  return renderWithTempestProviders(ui, { wrapper: AppTestProviders });
}
```

The `wrapper` sits **inside** `TempestProvider`, so toasts and screens keep the theme.

??? info "Mocking the API with `createMockHandlers`"
    `createMockHandlers([{ method: 'GET', path: '/todos', status: 200, body: [...] }])`
    normalizes response fixtures (default status and headers) for you to register on a
    mock server such as MSW. The SDK does not depend on MSW.

## Recap

- `jest.config.js` with `preset: 'tempest-react-native-sdk'`.
- `renderWithTempestProviders` renders with in-memory storage, a mock camera and fixed
  safe area; `providers` tweaks the `TempestProvider`.
- Use `wrapper` to add `QueryProvider` and `ToastProvider` when the screen needs them.
