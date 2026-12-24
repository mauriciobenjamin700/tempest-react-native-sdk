# Platform contract

The SDK makes a simple promise: **whatever lives outside `/ios` and `/android` works the
same on Android, iOS and the web**. This page explains where each API lives and the rules
that keep that promise. 🤝

## Three places

| Import | When |
| --- | --- |
| `tempest-react-native-sdk` and the domain subpaths (`/ui`, `/hooks`, `/http`, ...) | Works on Android, iOS and the web with the same API. Visual differences stay internal (`index.ios.tsx` / `index.android.tsx` files inside the package). |
| `tempest-react-native-sdk/ios` | Only exists, or only exists faithfully, on iOS: SwiftUI controls via `@expo/ui`, a native sheet with detents, Liquid Glass, SF Symbols, iOS haptics. |
| `tempest-react-native-sdk/android` | Only exists, or only exists faithfully, on Android: Jetpack Compose controls, Material You, back button, native toast. |

## On the wrong platform

A platform component or function used on the wrong platform **throws a clear `Error` in
development** (`__DEV__`) and **renders `null` (or does nothing) in production**. In dev
you find out right away; in production the app doesn't crash. Three exceptions, made for
shared code, do nothing off their platform in dev too: `triggerHaptic` (`/ios`),
`useMaterialYouThemeOverrides` (`/android`, which returns `undefined`) and
`useMaterialYouColors` (`/android`, which returns `{ colors: null, isDynamic: false }`).

Guard the call with `Platform.OS`:

```tsx title="src/components/DueDateField.tsx"
import { useState } from 'react';
import { Platform } from 'react-native';

import { DatePicker } from 'tempest-react-native-sdk/ios';
import { Input } from 'tempest-react-native-sdk/ui';

export function DueDateField() {
  const [date, setDate] = useState('');

  return Platform.OS === 'ios' ? (
    <DatePicker label="Due date" value={date} onChange={setDate} />
  ) : (
    <Input label="Due date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
  );
}
```

Or with platform files (`DueDateField.ios.tsx` + `DueDateField.tsx`), which is the right
way for **hooks**, since they can't be called conditionally. The tutorial shows both ways
in [Platform APIs](../tutorial/platform-apis.md).

!!! tip "Importing is not rendering"
    Importing `/ios` in a file that also runs on Android is allowed: the error only
    happens when the API is **used** on the wrong platform. Just remember the `/ios` peers
    must be installed, because Metro bundles the same code for every platform.

## The internal rules

Inside the repository, `npm run check:platform` enforces the contract:

- Only files in `src/ios/` and the `src/sdk/ios.ts` entry import `src/ios`; the same holds
  for `src/android/` and `src/sdk/android.ts`.
- No other entry (the root, `/ui`, `/hooks`, ...) imports a platform entry. That's why
  importing the root never pulls SwiftUI or Jetpack Compose into your bundle.

## Recap

- Outside `/ios` and `/android`: same API on every platform.
- In `/ios` and `/android`: error in dev, `null` in production on the wrong platform.
- Guard with `Platform.OS` or with `.ios.tsx`/`.android.tsx` files.
