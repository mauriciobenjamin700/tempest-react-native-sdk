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
      device. `subscribe()` rejects with the `expo-notifications` error in those cases.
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

import { PushPermissionDeniedError, usePushSubscription, type PushToken } from 'tempest-react-native-sdk/push';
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

  async function enable() {
    try {
      await push.subscribe();
    } catch (error) {
      if (error instanceof PushPermissionDeniedError) {
        await Linking.openSettings();
      }
    }
  }

  return (
    <View style={{ gap: 8 }}>
      <Text>Permissão: {push.permission}</Text>
      {push.permission === 'denied' ? (
        <Text>Ative as notificações nos ajustes do sistema.</Text>
      ) : null}
      {push.error ? <Text>{push.error.message}</Text> : null}
      {push.subscribed ? (
        <Button label="Desativar notificações" disabled={push.loading} onPress={() => void push.unsubscribe().catch(() => undefined)} />
      ) : (
        <Button label="Ativar notificações" disabled={push.loading} onPress={() => void enable()} />
      )}
    </View>
  );
}
```

!!! warning "`subscribe` and `unsubscribe` reject"
    Both store the error in `error` **and** rethrow it. Always handle the promise
    (`try/catch` or `.catch`), or the error becomes an *unhandled rejection*.

### Result (`UsePushSubscriptionResult`)

| Field | Type | Description |
| --- | --- | --- |
| `supported` | `boolean` | `true` on Android and iOS. |
| `permission` | `PushPermission` | `'granted' \| 'denied' \| 'default' \| 'unsupported'` (`'default'` = not asked yet). |
| `subscribed` | `boolean` | A token is registered on this device. |
| `token` | `PushToken \| null` | Native addition: the registered token. |
| `loading` | `boolean` | `subscribe`/`unsubscribe` in flight. |
| `error` | `Error \| null` | Last `subscribe`/`unsubscribe` error. |
| `subscribe()` | `() => Promise<void>` | Asks permission, gets the token, calls `onSubscribe`. |
| `unsubscribe()` | `() => Promise<void>` | Calls `onUnsubscribe` and unregisters the device. |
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

!!! warning "The tap that opened the app"
    `onResponse` only receives taps while the component is mounted. The tap that
    **launched** the app from scratch may arrive before that; for that case call
    `Notifications.getLastNotificationResponseAsync()` from `expo-notifications` at
    startup.

!!! info "Difference from web"
    On web, messages are handled in the service worker. The listeners are a native
    addition. The native `useNotificationInbox` does not listen to a service worker on
    Android/iOS: feed it with `add`, as above.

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

!!! warning "Stable `onChange`"
    Declare `onChange` outside the component (or with `useCallback`). Every handler
    depends on its identity: an inline arrow changes `add` and friends on every render, and
    a `useEffect` that calls `add` starts looping.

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
| `subscribe()` | `Promise<PushToken>` | Permission + token + `onSubscribe`. |
| `getSubscription()` | `Promise<PushToken \| null>` | Token in memory, or recovered on a *cold start* when the device was subscribed. |
| `isSubscribed()` | `Promise<boolean>` | Permission granted **and** a token. |
| `unsubscribe()` | `Promise<boolean>` | `onUnsubscribe`, then **always** unregisters. `false` when there was no token. |

`expo-notifications` keeps no "subscribed" state, and asking for the token again
re-registers the device. So the client keeps a durable flag in `storage`: reading the state
never creates a subscription, and `unsubscribe` fetches the token even without the flag,
so a logout always releases the device.

`mapPushPermission(response)` converts the `expo-notifications` response into a
`PushPermission`; iOS provisional authorization counts as `'granted'`.

## Errors

| Class | When | Fields |
| --- | --- | --- |
| `PushUnsupportedError` | `requestPermission`/`subscribe` off Android/iOS. | — |
| `PushPermissionDeniedError` | The user denied the permission in `subscribe`. | — |
| `PushUnsubscribeError` | `onUnsubscribe` failed. The device was unregistered anyway. | `token`, `deviceUnsubscribed`, `cause` |

Errors from `expo-notifications` itself (Expo Go on Android, simulator, missing
`projectId`) come through unwrapped. The three classes' messages are fixed in PT-BR.

## Recap

- Install `expo-notifications`; remote push needs a development build and a physical
  device.
- `usePushSubscription({ onSubscribe, onUnsubscribe })` handles permission, token and
  state.
- Handle the rejection of `subscribe`/`unsubscribe`.
- `configureForegroundNotifications` once, or Android hides the notification.
- `usePushNotificationListeners` + `useNotificationInbox` + `NotificationCenter` = an
  in-app inbox.
- `unsubscribe` always releases the device; `PushUnsubscribeError` tells what was left on
  the backend.
