# Push notifications (`/push`)

Ask for permission, get the device token, hand it to the backend, listen to notifications
and taps, and release the device on logout. All on top of `expo-notifications`, with the
same `subscribe` / `unsubscribe` / `isSubscribed` flow as the web's `WebPushClient`. 🔔

```tsx
import { usePushSubscription, configureForegroundNotifications } from 'tempest-react-native-sdk/push';
```

## Install the peer

```bash
npx expo install expo-notifications
```

!!! warning "Development build and physical device"
    - **Android in Expo Go cannot obtain a remote push token**: make a *development
      build* (`npx expo run:android` or `npx eas-cli@latest build --profile development`).
    - **Emulators and simulators cannot obtain a token**: test remote push on a physical
      device. In those cases (and without a `projectId`), `ExpoPushClient.subscribe()`
      rejects with `PushTokenUnavailableError` (the original error on `cause`), and the
      hook puts that error on `error`.
    - The Expo token (`tokenType: 'expo'`, the default) needs the EAS `projectId`. By
      default it comes from the app config (`extra.eas.projectId`, written by
      `npx eas-cli@latest init`); pass `projectId` when it is not there.
    - Local notifications and the listeners work without a token.

!!! info "Difference from web"
    There is no VAPID, service worker or `PushSubscription`: the "subscription" is a
    `PushToken` (`{ type, data }`). On web `isPushSupported()` is `false`
    (`expo-notifications` does no web push); use `tempest-react-sdk`'s `WebPushClient`
    there. `urlBase64ToUint8Array` exists only for parity, for code shared with the web.

## How it works

1. The app asks for permission (on Android 13+, after creating a notification channel).
2. The OS hands out a token (Expo, or raw FCM/APNs with `tokenType: 'device'`).
3. `onSubscribe(token)` stores the token on **your** backend.
4. The backend sends through Expo's push service (or straight to FCM/APNs).
5. On logout, `onUnsubscribe(token)` deletes the backend row and the device is
   unregistered.

## The hook: `usePushSubscription`

```tsx
import { Linking, Text, View } from 'react-native';

import {
  PushTokenUnavailableError,
  usePushSubscription,
  type PushToken,
} from 'tempest-react-native-sdk/push';
import { Button } from 'tempest-react-native-sdk/ui';

async function saveToken(token: PushToken): Promise<void> {
  await fetch('https://api.example.com/api/push/tokens', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(token),
  });
}

async function deleteToken(token: PushToken): Promise<void> {
  await fetch(`https://api.example.com/api/push/tokens/${encodeURIComponent(token.data)}`, {
    method: 'DELETE',
  });
}

export function PushSettings() {
  const push = usePushSubscription({
    onSubscribe: saveToken,
    onUnsubscribe: deleteToken,
    androidChannel: { id: 'orders', name: 'Pedidos' },
  });

  if (!push.supported) return <Text>Push não disponível nesta plataforma.</Text>;

  return (
    <View style={{ gap: 8 }}>
      <Text>Permissão: {push.permission}</Text>
      {push.permission === 'denied' ? (
        <Button label="Abrir ajustes do sistema" onPress={() => void Linking.openSettings()} />
      ) : null}
      {push.error instanceof PushTokenUnavailableError ? (
        <Text>Este aparelho não recebe push (Expo Go no Android ou simulador).</Text>
      ) : push.error ? (
        <Text>{push.error.message}</Text>
      ) : null}
      {push.subscribed ? (
        <Button label="Desativar notificações" disabled={push.loading} onPress={() => void push.unsubscribe()} />
      ) : (
        <Button label="Ativar notificações" disabled={push.loading} onPress={() => void push.subscribe()} />
      )}
    </View>
  );
}
```

!!! info "`subscribe` and `unsubscribe` never reject"
    Both resolve once settled and expose the failure **only** on `error`, so
    `onPress={() => void push.subscribe()}` is safe: no *unhandled rejection* and no
    `try/catch` to write. To react to the kind of error, check `push.error` in the render
    (like the `instanceof PushTokenUnavailableError` above). Up to the previous version they
    also rethrew; an old `try/catch` around them no longer catches anything.

### Result (`UsePushSubscriptionResult`)

| Field | Type | Description |
| --- | --- | --- |
| `supported` | `boolean` | `true` on Android and iOS. |
| `permission` | `PushPermission` | `'granted' \| 'denied' \| 'default' \| 'unsupported'` (`'default'` = not asked yet). |
| `subscribed` | `boolean` | A token is registered on this device. |
| `token` | `PushToken \| null` | Native addition: the registered token. |
| `loading` | `boolean` | `subscribe`/`unsubscribe` in flight. |
| `error` | `Error \| null` | Last `subscribe`/`unsubscribe` error (the only place a failure shows up). |
| `subscribe()` | `() => Promise<void>` | Asks permission, gets the token, calls `onSubscribe`. Never rejects; on failure `subscribed` stays `false` on a device that was not subscribed. |
| `unsubscribe()` | `() => Promise<void>` | Calls `onUnsubscribe` and unregisters the device. Never rejects; `subscribed` turns `false` whenever the device was released, even when the backend call failed. |
| `refresh()` | `() => Promise<void>` | Re-reads permission and subscription (e.g. back from Settings). |

On mount the hook restores `subscribed`/`token` when this device subscribed before and the
permission is still granted. It **never** registers a device that did not subscribe.

### Configuration (`PushClientConfig`)

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `onSubscribe` | `(token: PushToken) => Promise<void> \| void` | — | Stores the token on the backend. Required. |
| `onUnsubscribe` | `(token: PushToken) => Promise<void> \| void` | — | Deletes the token on the backend. A failure does not stop the device from being unregistered. |
| `tokenType` | `'expo' \| 'device'` | `'expo'` | `'device'` returns the raw FCM/APNs token. |
| `projectId` | `string` | from app config | EAS project for `getExpoPushTokenAsync`. |
| `androidChannel` | `PushAndroidChannel` | `{ id: 'default', name: 'Default', importance: DEFAULT }` | Channel created before the permission prompt. |
| `storage` | `StorageAdapter` | `createExpoStorage()` | Where the durable "subscribed" flag lives. Pass a **stable** adapter. |
| `storageKey` | `string` | `'@tempest/push-subscribed'` | Key of that flag. |

`PushToken.type` is `"expo"` for an Expo token and `"ios"`/`"android"` for a raw token.

!!! tip "Android channel"
    On Android 13+ the OS only shows the permission prompt once a channel exists. The
    client creates the `androidChannel` channel itself in `requestPermission()`. Use a
    stable `id`: users configure sound and importance per channel in Settings.
    `importance` is the `AndroidImportance` enum from `expo-notifications`.

## Notifications while the app is open

Without a *handler*, Android hides a notification that arrives while the app is in the
foreground. Call `configureForegroundNotifications` **once**, outside any component:

```tsx
import { Stack } from 'expo-router';

import { configureForegroundNotifications } from 'tempest-react-native-sdk/push';

configureForegroundNotifications((notification) => ({
  shouldPlaySound: notification.request.content.data?.silent !== true,
}));

export default function RootLayout() {
  return <Stack />;
}
```

`ForegroundNotificationBehavior` (all optional): `shouldShowBanner` (`true`),
`shouldShowList` (`true`), `shouldPlaySound` (`true`), `shouldSetBadge` (`false`, iOS).
It takes the object or a per-notification function. Off Android/iOS it does nothing.

## Listening to notifications and taps

`usePushNotificationListeners` registers both listeners for the component's lifetime and
reads the callbacks from the latest render. Combine it with `useNotificationInbox` (from
`tempest-react-native-sdk/hooks`) and `NotificationCenter` (from
`tempest-react-native-sdk/ui`) to get an in-app inbox:

```tsx
import { router } from 'expo-router';

import { useNotificationInbox } from 'tempest-react-native-sdk/hooks';
import { usePushNotificationListeners } from 'tempest-react-native-sdk/push';
import { NotificationCenter } from 'tempest-react-native-sdk/ui';

export function InboxScreen() {
  const inbox = useNotificationInbox({ limit: 50 });

  usePushNotificationListeners({
    onNotification: (notification) => {
      const { identifier, content } = notification.request;
      inbox.add({
        id: identifier,
        title: content.title ?? 'Notificação',
        body: content.body ?? undefined,
        receivedAt: notification.date,
      });
    },
    onResponse: (response) => {
      const url = response.notification.request.content.data?.url;
      if (typeof url === 'string') router.push(url);
    },
    includeInitialResponse: true,
  });

  return (
    <NotificationCenter items={inbox.items} onMarkRead={inbox.markRead} onDismiss={inbox.remove} />
  );
}
```

Imperative version: `addPushNotificationListener(listener)` and
`addPushResponseListener(listener)` return the function that removes the listener. Off
Android/iOS they are no-ops. `PushNotification` and `PushNotificationResponse` are the
`Notification` and `NotificationResponse` types of `expo-notifications`.

!!! info "Difference from web"
    On web, messages are handled in the service worker. The listeners are a native
    addition. The native `useNotificationInbox` does not listen to a service worker on
    Android/iOS: feed it with `add`, as above.

### The tap that opened the app

Listeners only receive taps while they are registered. The tap that **launched** the app
from scratch may arrive before that. With `includeInitialResponse: true` (as above) the
hook reads that tap on mount and hands it to the same `onResponse`, once: the stored
response is cleared (a remount does not navigate again) and, if the listener also
reports the same tap, it is not delivered twice.

Outside a component, at boot for example, use `getInitialPushResponse`:

```tsx
import { router } from 'expo-router';

import { getInitialPushResponse } from 'tempest-react-native-sdk/push';

export async function routeFromOpeningPush(): Promise<void> {
  const response = await getInitialPushResponse({ clear: true });
  const url = response?.notification.request.content.data?.url;
  if (typeof url === 'string') router.push(url);
}
```

`getInitialPushResponse({ clear })` resolves the most recent tap kept by
`expo-notifications` (`getLastNotificationResponse`), or `null` with no tap and off
Android/iOS. `clear: true` deletes the response after reading it, so it is handled once.

### `useNotificationInbox`

Local state of received notifications: newest first, deduplicated by `id`, with a limit.
It comes from `tempest-react-native-sdk/hooks` and pairs with `NotificationCenter` from
`/ui`, as in the example above.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `initialItems` | `readonly NotificationItem[]` | `[]` | Initial entries (what the API returned). |
| `listenToServiceWorker` | `boolean` | `true` | Only has an effect on web. |
| `messageType` | `string` | `'tempest:notification'` | `type` accepted from the service worker. |
| `limit` | `number` | `100` | The oldest drop out beyond this. |
| `onChange` | `(items) => void` | — | The place to persist the list. |

Returns `{ items, unreadCount, add, markRead, markUnread, markAllRead, remove, clear }`.

!!! tip "An inline `onChange` is safe"
    The hook reads `onChange` through a ref, always the latest render's version. An inline
    arrow does not change the identity of `add`, `markRead`, `remove` and friends, so a
    `useEffect` that depends on `add` does not loop (*Maximum update depth exceeded*).

## Imperative version: `ExpoPushClient`

For use outside React (a store, a logout service):

```tsx
import { ExpoPushClient, PushUnsubscribeError } from 'tempest-react-native-sdk/push';

const pushClient = new ExpoPushClient({
  onSubscribe: async (token) => {
    await fetch('https://api.example.com/api/push/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(token),
    });
  },
  onUnsubscribe: async (token) => {
    await fetch(`https://api.example.com/api/push/tokens/${encodeURIComponent(token.data)}`, {
      method: 'DELETE',
    });
  },
});

export async function logoutPush(): Promise<void> {
  try {
    await pushClient.unsubscribe();
  } catch (error) {
    if (error instanceof PushUnsubscribeError && error.deviceUnsubscribed) {
      console.warn('Aparelho liberado; a linha no backend ficou para trás', error.token);
      return;
    }
    throw error;
  }
}
```

| Method | Returns | Description |
| --- | --- | --- |
| `ExpoPushClient.isSupported()` | `boolean` | Static; same as `isPushSupported()`. |
| `getPermission()` | `Promise<PushPermission>` | Current permission, without asking. |
| `requestPermission()` | `Promise<PushPermission>` | Creates the channel (Android) and asks. Throws `PushUnsupportedError` off Android/iOS. |
| `subscribe()` | `Promise<PushToken>` | Permission + token + `onSubscribe`. Throws `PushTokenUnavailableError` without a token. |
| `getSubscription()` | `Promise<PushToken \| null>` | Token in memory, or recovered on a *cold start* when the device was subscribed. |
| `isSubscribed()` | `Promise<boolean>` | Permission granted **and** a token. |
| `unsubscribe()` | `Promise<boolean>` | `onUnsubscribe`, then **always** unregisters. `false` when there was no token. |

`expo-notifications` keeps no "subscribed" state, and asking for the token again
re-registers the device. So the client keeps a durable flag in `storage`: reading the state
never creates a subscription, and `unsubscribe` fetches the token even without the flag,
so a logout always releases the device.

### When `onSubscribe` fails

Asking for the token already registers the device for remote push. So when `onSubscribe`
fails on a device that was **not** subscribed before the call, `subscribe` rolls the
registration back (`unregisterForNotificationsAsync`, best effort) and clears the
"subscribed" flag: the device does not keep receiving push the backend never stored while
the client reports not subscribed. On a device that **was** already subscribed (token in
memory or the flag set, the re-`subscribe` on app launch that refreshes the token), a
transient backend failure keeps the registration and the flag: a 503 does not silently
unsubscribe anyone. Either way the `onSubscribe` error comes through unwrapped.

`mapPushPermission(response)` converts the `expo-notifications` response into a
`PushPermission`; iOS provisional authorization counts as `'granted'`.

## Errors

| Class | When | Fields |
| --- | --- | --- |
| `PushUnsupportedError` | `requestPermission`/`subscribe` off Android/iOS. | — |
| `PushPermissionDeniedError` | The user denied the permission in `subscribe`. | — |
| `PushTokenUnavailableError` | `subscribe` could not get a token: Expo Go on Android (SDK 53+), iOS simulator, a build without an EAS `projectId`, missing FCM/APNs credentials or no network. | `tokenType` (`'expo' \| 'device'`), `cause` (the original `expo-notifications` error) |
| `PushUnsubscribeError` | `onUnsubscribe` failed. The device was unregistered anyway. | `token`, `deviceUnsubscribed`, `cause` |

A failure to get the token no longer comes through raw: it is wrapped in
`PushTokenUnavailableError`, with the original `expo-notifications` error on `cause`. The
four classes' messages are PT-BR; each has a stable `code` (`PushErrorCode`:
`'unsupported'`, `'permissionDenied'`, `'tokenUnavailable'`, `'unsubscribeFailed'`)
whose sentence, in pt-BR and English, is at `tempest.push.<code>` in the catalog. To show
it in the app's language, use `` t(`tempest.push.${error.code}`) ``.

## Soft ask before the system dialog

`subscribe({ prompt: true })` (in the hook, with a `ModalsProvider`) or
`client.subscribe({ prompt: ask })` (in the class, with the `ask` of
`usePermissionPrompt`) shows the SDK's styled modal before the system dialog. "Not now"
does not call the system: the hook exposes a `PushPermissionDeniedError` on `error` and
`permission` stays `'default'`. The Android channel is created before the dialog, as
always. Without `prompt`, nothing changes. Details in
[Asking permission with context](../tutorial/permission-prompt.md).

## Recap

- Install `expo-notifications`; remote push needs a development build and a physical
  device.
- `usePushSubscription({ onSubscribe, onUnsubscribe })` handles permission, token and
  state.
- The hook's `subscribe`/`unsubscribe` never reject: read the failure on `error`.
- `PushTokenUnavailableError` = this device/build gives no token (Expo Go on Android,
  simulator, no `projectId`).
- `onSubscribe` failed on a new device? The registration is rolled back; on an already
  subscribed one, it is kept.
- `configureForegroundNotifications` once, or Android hides the notification.
- `usePushNotificationListeners` + `useNotificationInbox` + `NotificationCenter` = an
  in-app inbox; `includeInitialResponse: true` (or `getInitialPushResponse`) handles the
  tap that opened the app.
- `unsubscribe` always releases the device; `PushUnsubscribeError` tells what was left on
  the backend.
