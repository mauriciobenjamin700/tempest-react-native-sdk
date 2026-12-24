# Pedir permissão com contexto

O diálogo de permissão do sistema é UI do iOS e do Android: nenhum app consegue mudar a
cor, o texto do botão ou colocar uma ilustração nele. E ele chega sem contexto: o usuário
vê "Permitir que o app acesse a câmera?" antes de entender por quê.

O padrão dos apps grandes é o **pré-pedido** ("soft ask"): um modal do próprio app explica
o motivo, com a marca e um ícone, e só depois de "Permitir" o diálogo do sistema aparece.
O SDK entrega isso pronto no `PermissionPrompt` e no `usePermissionPrompt`, de
`tempest-react-native-sdk/screens`. 🙋

## Quando usar o pré-pedido

- **No iOS o sistema pergunta uma vez só.** Depois de um "Não permitir", o
  `request*PermissionsAsync` passa a resolver `denied` sem mostrar nada, e o único caminho
  é o app Ajustes. O pré-pedido protege essa única chance: se o usuário responde
  "Agora não" no modal do app, o SDK **não** chama o sistema, e você pode perguntar de
  novo mais tarde, num momento melhor.
- **No Android** a segunda recusa vira permanente (`canAskAgain: false`). O mesmo cuidado
  vale.
- **Peça no momento em que o recurso é usado**, não na abertura do app: ao tocar em
  "Escanear", ao ativar avisos, ao começar uma gravação. O texto do pré-pedido fica
  óbvio e a taxa de aceite sobe.

!!! tip "Quando não usar"
    Se a tela inteira só existe por causa da permissão (um leitor de QR em tela cheia),
    o [`PermissionPage`](pages.md) é mais direto:
    ele troca a tela pelo pedido até a permissão sair.

## O fluxo

Cada vez que o prompt abre, ele lê o estado antes de mostrar qualquer coisa:

| Estado lido | O que acontece |
| --- | --- |
| `granted` | Resolve `granted` na hora, **sem mostrar** o modal. |
| `undetermined`, ou `denied` com `canAskAgain: true` | Mostra o pré-pedido. "Permitir" chama o diálogo do sistema e resolve o que ele responder; "Agora não" (ou o fundo, o botão voltar, `Escape`) fecha **sem chamar o sistema**. |
| `denied` com `canAskAgain: false` | Mostra a variante bloqueada, com "Abrir ajustes" (`Linking.openSettings()`). Quando o app volta para a frente (`AppState` → `active`), o estado é relido e, se o usuário ligou a permissão, resolve `granted`. |

Os textos padrão são os mesmos do `PermissionPage` (`tempest.permission.*`), em pt-BR e
en, e seguem o idioma do `I18nProvider`.

## Permissões suportadas

| `permission` | Peer carregada sob demanda |
| --- | --- |
| `camera` | `expo-camera` |
| `microphone` | `expo-audio` |
| `location` | `expo-location` (primeiro plano) |
| `notifications` | `expo-notifications` |
| `mediaLibrary` | `expo-image-picker` (galeria de fotos) |

Contatos, calendário e App Tracking Transparency (iOS) ainda não têm driver: as peers
`expo-contacts`, `expo-calendar` e `expo-tracking-transparency` não fazem parte do SDK.
Para elas, passe o seu próprio `driver` (veja a seção "Driver próprio" abaixo).

## Imperativo: `usePermissionPrompt`

Para um fluxo que começa num toque de botão, use o hook. Ele precisa de um
`ModalsProvider` (de `/ui`) acima, e é por ele que o modal aparece.

```tsx title="src/app/_layout.tsx"
import { Stack } from 'expo-router';
import { ModalsProvider } from 'tempest-react-native-sdk/ui';

export default function RootLayout() {
  return (
    <ModalsProvider>
      <Stack />
    </ModalsProvider>
  );
}
```

```tsx title="src/app/index.tsx"
import { router } from 'expo-router';
import { usePermissionPrompt } from 'tempest-react-native-sdk/screens';
import { Button } from 'tempest-react-native-sdk/ui';

export default function Home() {
  const { ask } = usePermissionPrompt();

  const openScanner = async () => {
    const status = await ask('camera', {
      title: 'Escanear o QR do pedido',
      rationale: 'Usamos a câmera só para ler o código. Nenhuma foto é salva.',
    });
    if (status === 'granted') router.push('/scanner');
  };

  return <Button label="Escanear" onPress={() => void openScanner()} />;
}
```

`ask(kind, options?)` resolve `'granted' | 'denied' | 'undetermined'`:

- já concedida → `granted` sem modal;
- "Agora não" → o estado atual (`undetermined` ou `denied`), sem chamar o sistema;
- "Permitir" → a resposta do sistema.

Duas chamadas ao mesmo tempo para o mesmo `kind` dividem o mesmo modal e a mesma promise.
`ask` rejeita quando o estado não pode ser lido (por exemplo
`PermissionModuleUnavailableError`, quando a peer não está instalada).

### Opções

| Opção | Padrão | O que faz |
| --- | --- | --- |
| `presentation` | `'sheet'` | `'sheet'` sobe da borda de baixo (`Drawer`); `'dialog'` é um `Modal` centralizado. |
| `icon` | ícone da permissão | Ilustração acima do título, num círculo com o tom de destaque do tema. |
| `title` / `rationale` | catálogo `tempest.permission.<kind>.*` | Título e justificativa. |
| `labels` | catálogo | `{ allow, notNow, settings }`: "Permitir", "Agora não", "Abrir ajustes". |
| `locale` | idioma do `I18nProvider` | Idioma dos textos padrão. |
| `cooldownDays` | desligado | Depois de "Agora não", `ask` resolve sem mostrar o modal por N dias. |
| `storage` | AsyncStorage | Onde a recusa do `cooldownDays` fica guardada. |
| `driver` | módulo Expo da permissão | Leitura e pedido próprios (veja abaixo). |

### Não insistir: `cooldownDays`

```tsx
const status = await ask('notifications', { cooldownDays: 7 });
```

Depois de um "Agora não", as próximas chamadas por 7 dias resolvem o estado atual sem
abrir o modal. A data fica no AsyncStorage (chave
`PERMISSION_PROMPT_DISMISSED_KEY` + `/notifications`); sem AsyncStorage, fica em memória
e um aviso aparece em desenvolvimento. Passe `storage` para usar outro lugar.

## Declarativo: `PermissionPrompt`

Quando o estado já mora num componente, use o componente controlado:

```tsx
import { useState } from 'react';
import { PermissionPrompt } from 'tempest-react-native-sdk/screens';
import { Button } from 'tempest-react-native-sdk/ui';

export function LocationOptIn({ onReady }: { onReady: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label="Usar minha localização" onPress={() => setOpen(true)} />
      <PermissionPrompt
        permission="location"
        presentation="dialog"
        open={open}
        onClose={() => setOpen(false)}
        onResult={(status, outcome) => {
          if (status === 'granted') onReady();
          console.log('fim do prompt:', outcome);
        }}
      />
    </>
  );
}
```

`onResult(status, outcome)` roda uma vez por abertura; `outcome` diz como terminou:
`'already'` (já concedida), `'system'` (respondeu o diálogo do sistema), `'dismissed'`
("Agora não") ou `'settings'` (ligou nos ajustes e voltou). Depois vem `onClose`, onde
você volta `open` para `false`. Falha de leitura chega em `onError`.

## Integrações prontas

Os pontos do SDK que pedem permissão aceitam o pré-pedido como opção. **Sem a opção, o
comportamento é o de sempre**: o diálogo do sistema direto.

| Onde | Opção | "Agora não" vira |
| --- | --- | --- |
| `usePushSubscription().subscribe` (`/push`) | `subscribe({ prompt: true })` | `error` = `PushPermissionDeniedError`, `permission` = `'default'` |
| `ExpoPushClient.requestPermission` / `subscribe` | `{ prompt: ask }` | `'default'` / `PushPermissionDeniedError` |
| `useGeolocation` (`/geo`) | `{ prompt: true }` | `error.code === POSITION_PERMISSION_DENIED` |
| `usePositionTracker` / `createPositionTracker` | `{ prompt: true }` / `{ prompt: ask }` | `lastError.code === POSITION_PERMISSION_DENIED` |
| `AudioRecorder` (`/media`) | `permissionPrompt` | volta para o estado inicial (Gravar habilitado) |
| `CameraPreview` (`/camera`) | `permissionPrompt` | o portão continua pedindo a permissão |
| `createExpoImagePickerAdapter` | `createExpoImagePickerAdapter(undefined, { prompt: ask })` | `requestPermission` resolve o estado atual; captura lança `permission` |

Nos hooks e componentes, `true` usa os textos padrão e um objeto aceita as mesmas opções
do `ask` (`{ title, rationale, presentation, ... }`); eles pegam o `ask` do
`ModalsProvider` mais próximo. Nas APIs imperativas (classe e fábricas), passe o `ask` do
`usePermissionPrompt`, sozinho ou junto das opções (`{ ask, title: 'Avisos' }`).

```tsx
const push = usePushSubscription({ onSubscribe: saveToken });
<Button label="Ativar avisos" onPress={() => void push.subscribe({ prompt: { title: 'Avisos do pedido' } })} />

const position = useGeolocation({ prompt: true });

<AudioRecorder permissionPrompt onRecorded={upload} />
<CameraPreview permissionPrompt={{ presentation: 'dialog' }} enableBarcodeScanner onBarcodeScanned={read} />
```

!!! note "Push no Android"
    O `ExpoPushClient` cria o canal de notificação **antes** do diálogo do sistema, também
    quando o pré-pedido está ligado: no Android 13+ o diálogo não aparece sem um canal.

!!! note "Push provisório no iOS"
    Autorização provisória de notificação no iOS (entrega silenciosa na central, sem o
    diálogo) conta como concedida, como no `ExpoPushClient`: o pré-pedido não aparece.

## Driver próprio

O `driver` troca a leitura e o pedido do sistema. Serve para rodar um passo antes do
diálogo, para um tipo que o SDK não cobre, ou para testar e demonstrar o modal sem módulo
nativo (no navegador, por exemplo):

```tsx
import type { PermissionDriver } from 'tempest-react-native-sdk/screens';

const demoDriver: PermissionDriver = {
  get: async () => ({ status: 'undetermined', canAskAgain: true }),
  request: async () => ({ status: 'granted', granted: true }),
};

await ask('camera', { driver: demoDriver });
```

## Os textos do sistema no `app.json`

O pré-pedido não substitui a frase que o **próprio sistema** mostra no diálogo. No iOS ela
é obrigatória (`NSCameraUsageDescription` e afins no `Info.plist`) e vem dos config
plugins de cada módulo no `app.json`:

```json title="app.json"
{
  "expo": {
    "plugins": [
      ["expo-camera", {
        "cameraPermission": "Usamos a câmera para ler o QR do pedido.",
        "microphonePermission": "Usamos o microfone para gravar vídeos com som."
      }],
      ["expo-location", {
        "locationWhenInUsePermission": "Usamos sua localização para mostrar lojas próximas."
      }],
      ["expo-audio", {
        "microphonePermission": "Usamos o microfone para gravar notas de voz."
      }],
      ["expo-image-picker", {
        "photosPermission": "Usamos suas fotos para você escolher a imagem do perfil."
      }]
    ]
  }
}
```

| Plugin | Opção | Chave do `Info.plist` |
| --- | --- | --- |
| `expo-camera` | `cameraPermission` | `NSCameraUsageDescription` |
| `expo-camera` / `expo-audio` | `microphonePermission` | `NSMicrophoneUsageDescription` |
| `expo-location` | `locationWhenInUsePermission` | `NSLocationWhenInUseUsageDescription` |
| `expo-image-picker` | `photosPermission` | `NSPhotoLibraryUsageDescription` |

Notificações não pedem texto de uso no iOS. Mudou o `app.json`? Gere um novo
development build: config plugins só valem no binário.

## Recapitulando

- O diálogo do sistema não muda; o **pré-pedido** explica antes e protege a única
  pergunta do iOS.
- `usePermissionPrompt().ask(kind)` (com `ModalsProvider`) ou `<PermissionPrompt>`
  controlado.
- "Agora não" nunca chama o sistema; já concedida resolve sem modal; bloqueada leva aos
  ajustes e relê ao voltar.
- `cooldownDays` evita insistir; `driver` cobre passos extras e demos.
- Push, geolocalização, `AudioRecorder`, `CameraPreview` e o adapter de câmera ganharam a
  opção `prompt`/`permissionPrompt`; sem ela, nada muda.
- O texto do diálogo nativo continua vindo do config plugin no `app.json`.
