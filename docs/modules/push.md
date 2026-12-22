# Notificações push (`/push`)

Pedir permissão, obter o token do aparelho, entregá-lo ao backend, ouvir notificações e
toques, e liberar o aparelho no logout. Tudo sobre o `expo-notifications`, com o mesmo
fluxo `subscribe` / `unsubscribe` / `isSubscribed` do `WebPushClient` do web. 🔔

```tsx
import { usePushSubscription, configureForegroundNotifications } from 'tempest-react-native-sdk/push';
```

## Instale a peer

```bash
npx expo install expo-notifications
```

!!! warning "Development build e aparelho físico"
    - **Android no Expo Go não obtém token de push remoto**: gere um *development build*
      (`npx expo run:android` ou `npx eas-cli@latest build --profile development`).
    - **Emulador e simulador não obtêm token**: teste o push remoto num aparelho físico.
      `subscribe()` rejeita com o erro do `expo-notifications` nesses casos.
    - O token Expo (`tokenType: 'expo'`, padrão) precisa do `projectId` do EAS. Por padrão
      ele vem da configuração do app (`extra.eas.projectId`, gravado por
      `npx eas-cli@latest init`); passe `projectId` se não estiver lá.
    - Notificação local e os listeners funcionam sem token.

!!! info "Diferença do web"
    Não há VAPID, service worker nem `PushSubscription`: a "inscrição" é um `PushToken`
    (`{ type, data }`). Na web `isPushSupported()` é `false` (o `expo-notifications` não faz
    web push); use o `WebPushClient` do `tempest-react-sdk` lá.
    `urlBase64ToUint8Array` existe só pela paridade, para código compartilhado com o web.

## Como funciona

1. O app pede permissão (no Android 13+, depois de criar um canal de notificação).
2. O sistema entrega um token (Expo, ou FCM/APNs cru com `tokenType: 'device'`).
3. `onSubscribe(token)` grava o token no **seu** backend.
4. O backend envia pelo serviço de push da Expo (ou direto ao FCM/APNs).
5. No logout, `onUnsubscribe(token)` apaga a linha no backend e o aparelho é desregistrado.

## O hook: `usePushSubscription`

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

!!! warning "`subscribe` e `unsubscribe` rejeitam"
    Os dois guardam o erro em `error` **e** relançam. Sempre trate a promise (`try/catch` ou
    `.catch`), senão o erro vira *unhandled rejection*.

### Resultado (`UsePushSubscriptionResult`)

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `supported` | `boolean` | `true` no Android e iOS. |
| `permission` | `PushPermission` | `'granted' \| 'denied' \| 'default' \| 'unsupported'` (`'default'` = ainda não perguntado). |
| `subscribed` | `boolean` | Há token registrado neste aparelho. |
| `token` | `PushToken \| null` | Adição nativa: o token registrado. |
| `loading` | `boolean` | `subscribe`/`unsubscribe` em andamento. |
| `error` | `Error \| null` | Último erro de `subscribe`/`unsubscribe`. |
| `subscribe()` | `() => Promise<void>` | Pede permissão, obtém o token, chama `onSubscribe`. |
| `unsubscribe()` | `() => Promise<void>` | Chama `onUnsubscribe` e desregistra o aparelho. |
| `refresh()` | `() => Promise<void>` | Relê permissão e inscrição (ex.: ao voltar dos ajustes). |

Ao montar, o hook restaura `subscribed`/`token` se este aparelho se inscreveu antes e a
permissão continua concedida. Ele **nunca** registra um aparelho que não se inscreveu.

### Configuração (`PushClientConfig`)

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `onSubscribe` | `(token: PushToken) => Promise<void> \| void` | — | Grava o token no backend. Obrigatória. |
| `onUnsubscribe` | `(token: PushToken) => Promise<void> \| void` | — | Apaga o token no backend. Falhar não impede desregistrar o aparelho. |
| `tokenType` | `'expo' \| 'device'` | `'expo'` | `'device'` devolve o token FCM/APNs cru. |
| `projectId` | `string` | da config do app | Projeto EAS para `getExpoPushTokenAsync`. |
| `androidChannel` | `PushAndroidChannel` | `{ id: 'default', name: 'Default', importance: DEFAULT }` | Canal criado antes do pedido de permissão. |
| `storage` | `StorageAdapter` | `createExpoStorage()` | Onde fica a marca durável "inscrito". Passe um adapter **estável**. |
| `storageKey` | `string` | `'@tempest/push-subscribed'` | Chave dessa marca. |

`PushToken.type` é `"expo"` para token Expo e `"ios"`/`"android"` para token cru.

!!! tip "Canal do Android"
    No Android 13+ o sistema só mostra o pedido de permissão depois que existe um canal. O
    cliente cria o canal de `androidChannel` sozinho em `requestPermission()`. Use um `id`
    estável: o usuário configura som e importância por canal nos ajustes.
    `importance` é o enum `AndroidImportance` do `expo-notifications`.

## Notificação com o app aberto

Sem um *handler*, o Android esconde a notificação que chega com o app em primeiro plano.
Chame `configureForegroundNotifications` **uma vez**, fora de componente:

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

`ForegroundNotificationBehavior` (todos opcionais): `shouldShowBanner` (`true`),
`shouldShowList` (`true`), `shouldPlaySound` (`true`), `shouldSetBadge` (`false`, iOS).
Aceita o objeto ou uma função por notificação. Fora do Android/iOS não faz nada.

## Ouvir notificações e toques

`usePushNotificationListeners` registra os dois listeners pela vida do componente e lê os
callbacks do render mais recente. Junte com o `useNotificationInbox` (de
`tempest-react-native-sdk/hooks`) e o `NotificationCenter` (de `tempest-react-native-sdk/ui`)
para ter uma caixa de entrada no app:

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

Versão imperativa: `addPushNotificationListener(listener)` e
`addPushResponseListener(listener)` devolvem a função que remove o listener. Fora do
Android/iOS são no-op. `PushNotification` e `PushNotificationResponse` são os tipos
`Notification` e `NotificationResponse` do `expo-notifications`.

!!! warning "O toque que abriu o app"
    `onResponse` só recebe toques enquanto o componente está montado. O toque que **abriu**
    o app a partir do zero pode chegar antes disso; para esse caso use
    `Notifications.getLastNotificationResponseAsync()` do `expo-notifications` na
    inicialização.

!!! info "Diferença do web"
    No web, as mensagens são tratadas no service worker. Os listeners são adição nativa.
    O `useNotificationInbox` nativo não escuta service worker no Android/iOS: alimente com
    `add`, como acima.

### `useNotificationInbox`

Estado local das notificações recebidas: mais nova primeiro, sem duplicar por `id`, com
limite. Vem de `tempest-react-native-sdk/hooks` e combina com o `NotificationCenter` de
`/ui`, como no exemplo acima.

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `initialItems` | `readonly NotificationItem[]` | `[]` | Entradas iniciais (o que a API devolveu). |
| `listenToServiceWorker` | `boolean` | `true` | Só tem efeito no web. |
| `messageType` | `string` | `'tempest:notification'` | `type` aceito do service worker. |
| `limit` | `number` | `100` | As mais antigas saem além disso. |
| `onChange` | `(items) => void` | — | Lugar de persistir a lista. |

Retorna `{ items, unreadCount, add, markRead, markUnread, markAllRead, remove, clear }`.

!!! warning "`onChange` estável"
    Declare `onChange` fora do componente (ou com `useCallback`). Todos os handlers
    dependem da identidade dele: uma arrow inline muda `add` e cia. a cada render, e um
    `useEffect` que chama `add` passa a rodar em loop.

## Versão imperativa: `ExpoPushClient`

Para usar fora de React (um store, um serviço de logout):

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

| Método | Retorno | Descrição |
| --- | --- | --- |
| `ExpoPushClient.isSupported()` | `boolean` | Estático; igual a `isPushSupported()`. |
| `getPermission()` | `Promise<PushPermission>` | Permissão atual, sem perguntar. |
| `requestPermission()` | `Promise<PushPermission>` | Cria o canal (Android) e pergunta. Lança `PushUnsupportedError` fora do Android/iOS. |
| `subscribe()` | `Promise<PushToken>` | Permissão + token + `onSubscribe`. |
| `getSubscription()` | `Promise<PushToken \| null>` | Token em memória, ou recuperado no *cold start* se o aparelho estava inscrito. |
| `isSubscribed()` | `Promise<boolean>` | Permissão concedida **e** token. |
| `unsubscribe()` | `Promise<boolean>` | `onUnsubscribe`, depois desregistra **sempre**. `false` quando não havia token. |

O `expo-notifications` não guarda "estou inscrito", e pedir o token de novo re-registra o
aparelho. Por isso o cliente mantém uma marca durável em `storage`: ler o estado nunca
cria inscrição, e `unsubscribe` busca o token mesmo sem a marca, para o logout sempre
liberar o aparelho.

`mapPushPermission(response)` converte a resposta do `expo-notifications` em
`PushPermission`; a autorização provisória do iOS conta como `'granted'`.

## Erros

| Classe | Quando | Campos |
| --- | --- | --- |
| `PushUnsupportedError` | `requestPermission`/`subscribe` fora do Android/iOS. | — |
| `PushPermissionDeniedError` | O usuário negou a permissão em `subscribe`. | — |
| `PushUnsubscribeError` | `onUnsubscribe` falhou. O aparelho foi desregistrado mesmo assim. | `token`, `deviceUnsubscribed`, `cause` |

Erros do próprio `expo-notifications` (Expo Go no Android, simulador, `projectId`
ausente) chegam sem embrulho. As mensagens das três classes são fixas em PT-BR.

## Recapitulando

- Instale `expo-notifications`; push remoto pede development build e aparelho físico.
- `usePushSubscription({ onSubscribe, onUnsubscribe })` cuida de permissão, token e estado.
- Trate a rejeição de `subscribe`/`unsubscribe`.
- `configureForegroundNotifications` uma vez, senão o Android esconde a notificação.
- `usePushNotificationListeners` + `useNotificationInbox` + `NotificationCenter` = caixa de
  entrada no app.
- `unsubscribe` sempre libera o aparelho; `PushUnsubscribeError` diz o que sobrou no
  backend.
