# Ready-made pages

The `tempest-react-native-sdk/screens` subpath ships complete screens that follow the app
theme and safe area. You only wire your domain actions and data. 🧩

| Page | When to use | Optional peers |
| --- | --- | --- |
| `StatusPage` | Shared shell for custom status screens (offline, suspended account) | — |
| `NotFoundPage` | Unmatched route (`src/app/+not-found.tsx`) | — |
| `ErrorPage` | `ErrorBoundary` fallback or HTTP error (`500`/`503`) | `expo-clipboard` (required at root) |
| `PermissionPage` / `usePermissionStatus` | Camera, microphone, location, notifications and photos (`mediaLibrary`) | `expo-camera`, `expo-audio`, `expo-location`, `expo-notifications`, `expo-image-picker` (only the one you use) |
| `PermissionPrompt` / `usePermissionPrompt` | Styled soft ask before the system dialog; see [Asking permission with context](permission-prompt.md) | the same as `PermissionPage` |
| `ForceUpdatePage` | Outdated binary or OTA update | `expo-application`, `expo-updates` |
| `MaintenancePage` | Maintenance window with ETA | — |
| `ProfilePage` | User profile with avatar, sections and sign-out | — |

## 1. Unmatched route (`NotFoundPage`)

```tsx title="src/app/+not-found.tsx"
import { NotFoundPage } from 'tempest-react-native-sdk/screens';

export default function NotFoundRoute() {
  return <NotFoundPage showPath homeHref="/" />;
}
```

- `homeHref` calls `router.replace` to return home.
- The "Back" button appears only when `router.canGoBack()` is `true` (or when you pass
  `onGoBack`).
- `showPath` displays the requested pathname to help support.

## 2. Error screen (`ErrorPage`)

```tsx title="src/app/_layout.tsx"
import { ErrorBoundary } from 'tempest-react-native-sdk/error-boundary';
import { ErrorPage } from 'tempest-react-native-sdk/screens';

<ErrorBoundary fallback={(props) => <ErrorPage {...props} showDetails={__DEV__} />}>
  <Stack />
</ErrorBoundary>
```

!!! warning "Technical details hidden by default"
    `showDetails` defaults to `false` to avoid leaking messages or stack traces in
    production. Turn it on in development to inspect and copy the error.

`TempestApiError` instances from `/http` (such as `503`) automatically pick suitable copy;
you can also pass `status={503}` directly.

## 3. System permissions (`PermissionPage`)

```tsx title="src/app/scanner.tsx"
import { PermissionPage } from 'tempest-react-native-sdk/screens';

export default function ScannerScreen() {
  return (
    <PermissionPage permission="camera">
      <BarcodeScanner />
    </PermissionPage>
  );
}
```

When a permission is permanently denied (`canAskAgain: false`), the button switches to
"Open settings" (`Linking.openSettings()`). Returning to the app (`AppState` `active`)
automatically refreshes `usePermissionStatus`.

!!! tip "Ask in a modal, without replacing the screen"
    To ask in the middle of a flow (a "Scan" button, turning on alerts), use the soft ask:
    [Asking permission with context](permission-prompt.md).

## 4. Force update and maintenance

```tsx
import {
  ForceUpdatePage,
  MaintenancePage,
  compareVersions,
} from 'tempest-react-native-sdk/screens';

if (compareVersions(currentVersion, minVersion) < 0) {
  return (
    <ForceUpdatePage
      minimumVersion={minVersion}
      preferOta
      storeUrl={{
        ios: 'https://apps.apple.com/app/id000000000',
        android: 'https://play.google.com/store/apps/details?id=com.example.app',
      }}
    />
  );
}
```

- While `dismissible` is `false` (default), the Android hardware back button is blocked.
- `MaintenancePage` accepts `until` (`Date` or ISO string), `onRetry` and `statusUrl`.

## 5. Profile (`ProfilePage`)

```tsx
import { ProfilePage } from 'tempest-react-native-sdk/screens';

<ProfilePage
  user={{ name: 'Maria Silva', email: 'maria@example.com', subtitle: 'Pro Plan' }}
  sections={[
    {
      title: 'Account',
      items: [{ id: 'plan', label: 'Plan', value: 'Pro', onPress: openBilling }],
    },
  ]}
  onEdit={openEditProfile}
  onSignOut={logout}
/>
```

Without `avatarUrl`, `Avatar` renders the user initials. Sign-out opens a `ConfirmDialog`
by default (`confirmSignOut={false}` skips confirmation).

## 6. Custom status screens (`StatusPage`)

`NotFoundPage`, `ErrorPage`, `ForceUpdatePage` and `MaintenancePage` all share the
`StatusPage` shell. Use it directly for domain screens (e.g. "Offline", "Account
suspended") with the same layout rhythm:

```tsx
import { StatusPage } from 'tempest-react-native-sdk/screens';
import { Button, Icon, ThemedText } from 'tempest-react-native-sdk/ui';

<StatusPage
  tone="warning"
  alert
  icon={<Icon name="triangle-exclamation-point" size={32} />}
  title="No connection"
  description="Check your internet and try again."
  meta={<ThemedText type="caption">offline</ThemedText>}
  actions={<Button label="Try again" onPress={retry} />}
/>
```

!!! note "Accessibility"
    The title renders with `accessibilityRole="header"`. When `alert={true}`, the content
    column gets `accessibilityRole="alert"` and `accessibilityLiveRegion="assertive"`.

## 7. In another language

`NotFoundPage`, `ErrorPage`, `PermissionPage`, `MaintenancePage` and `ProfilePage` read
the `I18nProvider` catalog (see [i18n](../modules/i18n.md)): the default texts follow
its language, and the `tempest.notFound.*`, `tempest.errorPage.*`,
`tempest.permission.*`, `tempest.maintenance.*` and `tempest.profilePage.*` keys
replace each sentence. Every page also takes `locale` (any tag; English for
`en`/`en-*`, pt-BR otherwise), which pins the language without looking at the catalog.
The text props (`title`, `description`, `retryLabel`...) win over everything.

```tsx
<NotFoundPage locale="en" showPath homeHref="/" />
```

- `MaintenancePage` formats `until` in the resolved language.
- `ProfilePage` passes `locale` on to the "Sign out" `ConfirmDialog`.
- `ForceUpdatePage` still has fixed pt-BR text.

## Recap

- All ready-made pages live in `tempest-react-native-sdk/screens`.
- The texts follow the `I18nProvider`; `locale` pins one page's language.
- Permission, version and OTA native modules are optional peers loaded lazily.
- Use `compareVersions(current, minimum)` to decide when to show `ForceUpdatePage`.
