# WebRTC (`/webrtc`)

Chamada de áudio e vídeo entre aparelhos, sem servidor de mídia no meio: cada
participante abre uma conexão direta com cada outro (topologia *mesh*). O subpath
`/webrtc` traz a sala inteira (`createPeerMesh`), canais de dados, captura de câmera e
microfone, o componente que desenha o vídeo (`MediaStreamView`), medição do link e o
ajuste fino de Opus e bitrate.

```tsx
import {
  createPeerMesh,
  MediaStreamView,
  useLinkStats,
  useUserMedia,
} from 'tempest-react-native-sdk/webrtc';
```

**A sinalização é sua.** A mesh produz e aceita três mensagens (`offer`, `answer`,
`ice`) e não sabe nada de sala, identidade ou entrega. O transporte natural é um
[WebSocket](websocket.md).

## Instalação: peer opcional + development build

O motor WebRTC vem do `react-native-webrtc`, que tem código nativo:

```bash
npx expo install react-native-webrtc @config-plugins/react-native-webrtc
```

Adicione o config plugin ao `app.json` (as strings de permissão do iOS são opções
dele):

```json
{
  "expo": {
    "plugins": [
      [
        "@config-plugins/react-native-webrtc",
        {
          "cameraPermission": "Usamos a câmera nas chamadas de vídeo.",
          "microphonePermission": "Usamos o microfone nas chamadas."
        }
      ]
    ]
  }
}
```

E gere um **development build**: `npx expo run:android`, `npx expo run:ios` ou
`npx eas-cli@latest build --profile development`.

!!! warning "Não funciona no Expo Go"
    O Expo Go só traz os módulos nativos que vêm com ele, e o `react-native-webrtc` não
    é um deles. No Expo Go, capturar mídia ou abrir conexão lança
    `WebRtcUnavailableError`.

O pacote é carregado **sob demanda**, nunca por import estático. Então:

- Sem o pacote, o subpath continua empacotando, e as funções puras (`tuneOpus`,
  `setTunedLocalDescription`, `setSenderBitrate`, `createLinkStatsSampler`,
  `scaleForRoom`, `resolveDegradation`, `stopMediaStream`) funcionam.
- O que toca o nativo (`getUserMedia`, `enumerateMediaDevices`, o primeiro `addPeer`
  ou a primeira oferta recebida, `MediaStreamView` sem `fallback` e com um stream) lança
  `WebRtcUnavailableError`.
- Uma falha de carga não fica em cache: instale, gere o build de novo e recarregue o
  bundle.

As constantes `WEBRTC_PACKAGE` (`"react-native-webrtc"`) e `WEBRTC_CONFIG_PLUGIN`
(`"@config-plugins/react-native-webrtc"`) trazem esses nomes, para mensagens de setup.

## Antes de tudo: `isWebRtcAvailable`

Esconda o botão de chamada onde ela não vai funcionar, em vez de mostrar um erro:

```tsx
import { Button, Text } from 'react-native';

import { isWebRtcAvailable, WEBRTC_PACKAGE } from 'tempest-react-native-sdk/webrtc';

export function CallButton({ onCall }: { onCall: () => void }) {
  if (!isWebRtcAvailable()) {
    return <Text>Chamadas precisam do {WEBRTC_PACKAGE} num development build.</Text>;
  }
  return <Button title="Ligar" onPress={onCall} />;
}
```

### `WebRtcUnavailableError`

Lançado quando o pacote não está instalado ou o módulo nativo não está no binário. A
mensagem explica o conserto e o erro original fica em `cause`:

```tsx
import { getUserMedia, WebRtcUnavailableError } from 'tempest-react-native-sdk/webrtc';

export async function openMicrophone() {
  try {
    return await getUserMedia({ audio: true });
  } catch (error) {
    if (error instanceof WebRtcUnavailableError) {
      console.warn('Sem WebRTC neste build:', error.message);
      return null;
    }
    throw error;
  }
}
```

## Captura de câmera e microfone

### `useUserMedia`

Abre a câmera e/ou o microfone e expõe status, erro classificado e o stream. Por
padrão pede câmera frontal + microfone:

```tsx
import { Button, Text, View } from 'react-native';

import { MediaStreamView, useUserMedia } from 'tempest-react-native-sdk/webrtc';

export function SelfPreview() {
  const { status, error, stream, retry } = useUserMedia({
    constraints: { audio: true, video: { facingMode: 'user', width: 640, height: 480 } },
    messages: { 'permission-denied': 'Libere a câmera nas configurações.' },
  });

  if (status === 'error' && error) {
    return (
      <View>
        <Text>{error.message}</Text>
        {error.kind !== 'unsupported' ? <Button title="Tentar de novo" onPress={retry} /> : null}
      </View>
    );
  }

  return <MediaStreamView stream={stream} mirror style={{ width: 160, height: 240 }} />;
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `constraints` | `WebRtcMediaConstraints` | `{ audio: true, video: { facingMode: 'user' } }` | O que capturar. Lido ao (re)iniciar: mude e chame `retry()`. |
| `enabled` | `boolean` | `true` | Com `false`, não pede nada; virar `false` libera um stream já aberto. |
| `messages` | `Partial<Record<MediaAccessErrorKind, string>>` | — | Troca a mensagem (em inglês) de cada tipo de erro. O `kind` não muda. |

Retorna `{ status, error, stream, retry }`. `status` é `'idle' | 'loading' | 'ready' | 'error'`.
O stream é parado ao desmontar, no `retry()` e quando `enabled` vira `false`.

!!! info "Sem o pacote, o hook não lança"
    Diferente de `getUserMedia`, o hook reporta `status: "error"` com
    `error.kind === "unsupported"` quando o `react-native-webrtc` não está no binário.

!!! info "Diferença do web"
    É o equivalente ao `useCameraStream` do web, mas não existe `<video>` para
    receber um `videoRef`: o hook devolve o stream e você o desenha com
    `MediaStreamView`.

### Funções: `getUserMedia`, `enumerateMediaDevices`, `stopMediaStream`, `classifyMediaError`

```tsx
import {
  classifyMediaError,
  enumerateMediaDevices,
  getUserMedia,
  stopMediaStream,
  type WebRtcMediaStreamLike,
} from 'tempest-react-native-sdk/webrtc';

export async function openBackCamera(): Promise<WebRtcMediaStreamLike | null> {
  const devices = await enumerateMediaDevices();
  const back = devices.find((device) => device.kind === 'videoinput' && device.facing === 'environment');
  try {
    return await getUserMedia({
      audio: false,
      video: back ? { deviceId: back.deviceId } : { facingMode: 'environment' },
    });
  } catch (error) {
    const { kind, message } = classifyMediaError(error, 'camera');
    console.warn(kind, message);
    return null;
  }
}

export function hangUp(stream: WebRtcMediaStreamLike | null) {
  stopMediaStream(stream);
}
```

| Função | O que faz |
| --- | --- |
| `getUserMedia(constraints)` | Abre câmera e/ou microfone. O próprio `react-native-webrtc` pede as permissões do sistema. Lança `WebRtcUnavailableError` ou o erro `{ name, message }` da biblioteca. |
| `enumerateMediaDevices()` | Lista câmeras e microfones (`deviceId`, `groupId`, `kind`, `label`, `facing` nas câmeras). `[]` quando não há nenhum. |
| `stopMediaStream(stream)` | Para todas as faixas e libera o hardware. Pura: aceita `null` e não carrega o nativo. |
| `classifyMediaError(error, device?)` | Converte a falha em `MediaAccessError` (`{ kind, message }`), o mesmo formato do [`/audio`](audio.md). `device` é `'camera'` (padrão) ou `'microphone'`. |

Os `kind` possíveis:

| `kind` | Quando |
| --- | --- |
| `permission-denied` | `NotAllowedError` ou `SecurityError`: o usuário negou a permissão. |
| `not-found` | `NotFoundError` ou `OverconstrainedError`: nenhum aparelho bate com o pedido. |
| `in-use` | `NotReadableError` ou `AbortError`: outro app está usando o hardware. |
| `unsupported` | `WebRtcUnavailableError`: módulo nativo ausente. |
| `unknown` | Qualquer outra coisa (a mensagem original é preservada). |

`"insecure"` (contexto inseguro) existe no tipo mas nunca sai daqui: app nativo não
tem essa regra.

`WebRtcMediaConstraints` aceita `audio` e `video` como `true` ou um objeto
`WebRtcTrackConstraints` com `width`, `height`, `frameRate`, `facingMode`
(`"user"`/`"environment"`), `deviceId` e `groupId` (número/string ou
`{ exact, ideal, min, max }`).

## Captura de tela (`getDisplayMedia` / `useScreenCapture`)

Espelha o `useScreenCapture` do `tempest-react-sdk` sobre o `mediaDevices.getDisplayMedia`
do `react-native-webrtc`:

```tsx
import { Button, Text, View } from 'react-native';

import {
  MediaStreamView,
  useScreenCapture,
} from 'tempest-react-native-sdk/webrtc';

export function ShareScreenButton() {
  const screen = useScreenCapture({
    constraints: { android: { createConfigForDefaultDisplay: true } },
    onEnded: () => console.log('compartilhamento encerrado pelo sistema'),
    onCancelled: () => console.log('usuário cancelou o seletor'),
  });

  if (!screen.supported) {
    return <Text>Captura de tela indisponível neste build.</Text>;
  }

  return (
    <View style={{ flex: 1 }}>
      <Button
        title={screen.status === 'sharing' ? 'Parar' : 'Compartilhar tela'}
        onPress={screen.status === 'sharing' ? screen.stop : screen.start}
      />
      {screen.error ? <Text>{screen.error.message}</Text> : null}
      <MediaStreamView stream={screen.stream} objectFit="contain" style={{ flex: 1 }} />
    </View>
  );
}
```

| Símbolo | O que faz |
| --- | --- |
| `getDisplayMedia(constraints?)` | Chama `mediaDevices.getDisplayMedia`. Lança `WebRtcUnavailableError` sem o pacote ou `ScreenCaptureUnavailableError` se o runtime não expuser `getDisplayMedia`. |
| `isScreenCaptureSupported()` | Devolve `true` apenas quando `react-native-webrtc` está presente e expõe `mediaDevices.getDisplayMedia`. |
| `useScreenCapture(options?)` | Gerencia `status` (`'idle' \| 'requesting' \| 'sharing' \| 'error'`), `stream`, `error`, `hasAudio`, `supported`, `start` e `stop`. Para o stream em `stop()` e ao desmontar; `NotAllowedError` aciona `onCancelled` em vez de `error`. |
| `classifyMediaError(error, 'screen')` | Classifica também `ScreenCaptureUnavailableError` como `kind: 'unsupported'`. |

!!! warning "Configuração nativa obrigatória"
    - **Android:** o binário precisa de um foreground service com
      `foregroundServiceType="mediaProjection"` (configurado via config plugin ou
      `AndroidManifest.xml`). Sem isso, o Android recusa a projeção em execução.
    - **iOS:** exige uma **Broadcast Upload Extension** num build assinado. O
      `isScreenCaptureSupported()` retorna `true` quando o método JS existe no pacote,
      mas a captura só conclui se a extensão nativa estiver configurada.
    - **PiP do iOS:** o `RTCPIPView` do `react-native-webrtc@155.0.2` depende de APIs
      legadas (`findNodeHandle` / `UIManager.dispatchViewManagerCommand`). Por isso ele
      não é reexportado em `/ios` por enquanto — fica pendente de validação num build
      iOS real com React Native 0.88.

## `MediaStreamView`

Desenha um stream local ou remoto com o `RTCView` do `react-native-webrtc`. É o
equivalente ao `<video srcObject>` do web.

```tsx
import { Text, View } from 'react-native';

import { MediaStreamView, type MeshPeer } from 'tempest-react-native-sdk/webrtc';

export function PeerTile({ peer }: { peer: MeshPeer }) {
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <MediaStreamView
        stream={peer.streams.cam ?? null}
        objectFit="cover"
        style={{ flex: 1 }}
        fallback={<Text style={{ color: '#fff' }}>Vídeo indisponível neste build</Text>}
      />
      <Text style={{ color: '#fff' }}>{peer.peerId} · {peer.connection}</Text>
    </View>
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `stream` | `WebRtcMediaStreamLike \| null` | obrigatório | O stream; `null` não desenha nada (ou o `fallback`, se o pacote faltar) e nem carrega o `react-native-webrtc`. |
| `mirror` | `boolean` | `false` | Espelha a imagem (o esperado num self view da câmera frontal). |
| `objectFit` | `'contain' \| 'cover'` | `'cover'` | `cover` corta para preencher; `contain` faz letterbox. |
| `zOrder` | `number` | — | Ordem de empilhamento quando superfícies de vídeo se sobrepõem (Android), ex.: `1` para o self view sobre o remoto. |
| `fallback` | `ReactNode` | — | Desenhado no lugar quando o `react-native-webrtc` não está no binário. |
| `style` | `StyleProp<ViewStyle>` | — | Dê um tamanho: a superfície nativa não tem tamanho próprio. |
| `testID` | `string` | — | Id de teste. |

!!! warning "Sem `fallback`, lança assim que houver stream"
    Com `stream={null}` e sem `fallback`, o componente não desenha nada e **não** carrega o
    `react-native-webrtc`: a tela da chamada abre no Expo Go antes de a chamada começar.
    Quando chega um stream e o pacote falta, ele lança `WebRtcUnavailableError`, para que o
    setup incompleto apareça no desenvolvimento. Passe um `fallback` se a tela também
    roda no Expo Go com a chamada em andamento.

!!! tip "Acessibilidade"
    O vídeo não tem texto: ponha o nome do participante e o estado (mudo, câmera
    desligada) num `Text` ao lado, como no exemplo, para o leitor de tela.

## `createPeerMesh`: a sala inteira

Uma `RTCPeerConnection` por participante, com as faixas de mídia (*slots*)
negociadas de uma vez. Mesma API do SDK web.

```tsx
import { useEffect, useRef, useState } from 'react';
import { FlatList, Text, View } from 'react-native';

import {
  createPeerMesh,
  MediaStreamView,
  useUserMedia,
  type MeshMessage,
  type MeshPeer,
  type MeshState,
  type PeerMesh,
} from 'tempest-react-native-sdk/webrtc';
import { createWebSocket } from 'tempest-react-native-sdk/ws';

type SignalFrame =
  | { type: 'welcome'; peers: string[] }
  | { type: 'peer-joined'; peerId: string }
  | { type: 'peer-left'; peerId: string }
  | (MeshMessage & { from: string });

export function CallScreen({ roomUrl }: { roomUrl: string }) {
  const [peers, setPeers] = useState<MeshPeer[]>([]);
  const [state, setState] = useState<MeshState>('connecting');
  const meshRef = useRef<PeerMesh | null>(null);
  const { stream } = useUserMedia();

  useEffect(() => {
    const socket = createWebSocket<SignalFrame>(roomUrl, {
      onMessage: ({ data }) => {
        const mesh = meshRef.current;
        if (!mesh) return;
        if (data.type === 'welcome') {
          for (const peerId of data.peers) void mesh.addPeer(peerId, { offerer: true });
        } else if (data.type === 'peer-joined') {
          void mesh.addPeer(data.peerId, { offerer: false });
        } else if (data.type === 'peer-left') {
          mesh.removePeer(data.peerId);
        } else {
          void mesh.accept(data);
        }
      },
    });
    const mesh = createPeerMesh({
      slots: [
        { name: 'mic', kind: 'audio' },
        { name: 'cam', kind: 'video' },
      ],
      send: (message) => socket.send(JSON.stringify(message)),
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
      onPeers: setPeers,
      onState: (next) => setState(next),
      onNotice: (reason) => console.warn('mesh:', reason),
    });
    meshRef.current = mesh;
    return () => {
      mesh.stop();
      socket.close();
      meshRef.current = null;
    };
  }, [roomUrl]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    void mesh.setLocalTrack('mic', stream?.getAudioTracks()[0] ?? null);
    void mesh.setLocalTrack('cam', stream?.getVideoTracks()[0] ?? null);
  }, [stream]);

  return (
    <View style={{ flex: 1 }}>
      <Text>Chamada: {state}</Text>
      <FlatList
        data={peers}
        keyExtractor={(peer) => peer.peerId}
        renderItem={({ item }) => (
          <MediaStreamView stream={item.streams.cam ?? null} style={{ height: 240 }} />
        )}
      />
      <MediaStreamView stream={stream} mirror zOrder={1} style={{ width: 120, height: 160 }} />
    </View>
  );
}
```

O fluxo:

1. O servidor anuncia entradas em ordem. Quem **chega depois** oferece
   (`offerer: true` para cada peer que já estava); quem já estava só responde
   (`offerer: false`). Exatamente um lado de cada link oferece, então não há *glare*.
2. Tudo o que a mesh quer enviar sai por `send`; tudo o que chega do servidor entra
   por `accept`.
3. `setLocalTrack(slot, track)` publica uma faixa em todos os links; `null` retrai
   (muta) **sem renegociar**: os slots foram negociados antes de existir faixa.

### Opções (`PeerMeshOptions`)

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `slots` | `readonly MeshSlot[]` | obrigatório | As faixas (`{ name, kind: 'audio' \| 'video' }`) que todo link negocia. **A ordem é protocolo**: os dois lados precisam da mesma lista. |
| `send` | `(message: MeshMessage) => void` | obrigatório | Entrega uma mensagem ao peer de `message.to`. |
| `iceServers` | `RTCIceServer[]` | — | Servidores STUN/TURN de toda conexão. |
| `onPeers` | `(peers: MeshPeer[]) => void` | — | A lista de peers ou algum stream mudou. |
| `onState` | `(state: MeshState, detail?: string) => void` | — | O estado agregado mudou. |
| `onDataChannel` | `(peerId, channel) => void` | — | O peer remoto abriu um canal de dados. |
| `onDataMessage` | `(peerId, label, data) => void` | — | Chegou mensagem em qualquer canal aberto ou aceito pela mesh. |
| `onNotice` | `(reason: string) => void` | — | Falha não fatal: `"offer_refused"`, `"offer_failed"`, `"empty_local_offer_sdp"`, `"empty_local_answer_sdp"`, `"link_failed"` (a conexão de um link foi para `failed`; vem a cada link, mesmo com outros no ar). |
| `acceptPeer` | `(peerId: string) => boolean` | aceita todos | Decide se a oferta de um peer desconhecido é respondida (ex.: "está no roster da sala?"). Recusa reporta `onNotice("offer_refused")`. |
| `quality` | `MeshQuality` | — | Limites iniciais do encoder. |
| `stats` | `MeshStatsOptions` | — | Mede todos os links num timer só. |
| `setLocalDescription` | `(connection, description) => Promise<unknown>` | `connection.setLocalDescription(description)` | Ponto para reescrever o SDP na saída (Opus). |

### A mesh (`PeerMesh`)

| Membro | Descrição |
| --- | --- |
| `addPeer(peerId, { offerer })` | Abre um link. O primeiro carrega o nativo e pode lançar `WebRtcUnavailableError`. |
| `removePeer(peerId)` | Fecha um link (e os canais de dados dele) e devolve a fatia de uplink aos outros. |
| `accept(message)` | Entrega à mesh um `offer`, `answer` ou `ice` vindo de `message.from`. |
| `setLocalTrack(slot, track)` | Publica (ou retrai, com `null`) uma faixa em todos os links. Chamadas sobrepostas no mesmo slot: a última vence. |
| `applyQuality(quality)` | Aplica limites do encoder, divididos pelo tamanho da sala. |
| `setIceServers(servers)` | Troca os servidores ICE dos links abertos daqui em diante. |
| `stop()` | Fecha tudo e reporta `closed`, **para sempre**. As faixas não são paradas: são suas (`stopMediaStream`). Para entrar de novo, crie outra mesh. |
| `peers` | Os peers como a mesh os vê agora. |
| `getConnection(peerId)` | A conexão de um link (`WebRtcPeerConnectionLike`) ou `null`. Escape para o que a mesh não modela. |
| `openDataChannel(peerId, label, init?)` | Abre um canal de dados próprio (veja abaixo). |
| `sendData(peerId, data)` | Manda uma mensagem pelo canal compartilhado do link; enfileira até ele abrir. |
| `broadcast(data)` | `sendData` para todos os peers; devolve para quantos foi. |
| `onData(listener)` | Escuta o que os peers mandam por `sendData`/`broadcast`; devolve o cancelamento. |

Cada `MeshPeer` traz `peerId`, `connection` (o `RTCPeerConnectionState`), `streams`
(stream recebido por nome de slot, `null` quando o peer não envia aquele slot) e
`stats` (só com a opção `stats`).

!!! info "Estado agregado"
    `onState(state, detail)` resume todos os links num estado só (`MeshState`):

    | Estado | Detalhe | Quando |
    | --- | --- | --- |
    | `"connecting"` | `"signaling"` ou `"negotiating"` | Sinalizando, ou links ainda negociando. |
    | `"connected"` | — ou `"alone"` | Pelo menos um link no ar; `"alone"` = quem chegou primeiro está sozinho, não falhando. |
    | `"reconnecting"` | `"ice_disconnected"` | Nenhum link no ar e pelo menos um `disconnected`: o ICE perdeu o caminho e ainda pode voltar. |
    | `"failed"` | o `peerId` | A conexão do **último** link falhou e ele saiu. Não é terminal: a mesh ainda aceita peers. |
    | `"closed"` | — | `stop()` foi chamado. |

    Um link que vai para `failed` ou `closed` é removido da lista de peers. Todo link que
    falha também chama `onNotice("link_failed")`, mesmo com outros links no ar, então um
    peer que cai numa sala cheia não some em silêncio.

## Canais de dados

Além de mídia, um link carrega mensagens arbitrárias (chat da chamada, cursor
compartilhado, reações) por `RTCDataChannel`. Para o caso comum, a mesh já tem um canal
por link e manda por ele:

```tsx
import { createPeerMesh, type MeshMessage } from 'tempest-react-native-sdk/webrtc';

export function createChatMesh(send: (message: MeshMessage) => void) {
  const mesh = createPeerMesh({ slots: [{ name: 'mic', kind: 'audio' }], send });

  const stopListening = mesh.onData((peerId, data) => {
    if (typeof data === 'string') console.log(`${peerId}: ${data}`);
  });

  return {
    mesh,
    say: (text: string) => mesh.broadcast(text),
    whisper: (peerId: string, text: string) => mesh.sendData(peerId, text),
    leave: () => {
      stopListening();
      mesh.stop();
    },
  };
}
```

- `sendData(peerId, data)` manda uma mensagem pelo canal compartilhado do link — o
  mesmo para todas as mensagens, criado pelo lado que oferece dentro do `addPeer` e
  adotado pelo lado que responde. Antes de o canal abrir (ou, de quem responde, antes de
  ele chegar), a mensagem espera numa fila de até `MESH_DATA_QUEUE_LIMIT` (256) e sai em
  ordem quando ele abre. Devolve `true` se mandou ou enfileirou; `false` se não há link
  para `peerId`, a mesh parou, o canal fechou ou a fila encheu.
- `broadcast(data)` faz o mesmo para todos os peers e devolve para quantos foi.
- `onData((peerId, data) => ...)` recebe o que os outros mandaram por `sendData` e
  `broadcast`, e devolve a função que cancela a inscrição. `data` é `MeshData`
  (`string | ArrayBuffer | ArrayBufferView`).
- `removePeer` e `stop()` fecham todos os canais do link — o compartilhado e os abertos
  por `openDataChannel` ou aceitos em `onDataChannel` — e descartam a fila.

### Canais próprios

Quando precisa de outras garantias de entrega (um canal sem ordem para o cursor, por
exemplo), abra um canal com rótulo seu:

```tsx
import { createPeerMesh, type MeshMessage } from 'tempest-react-native-sdk/webrtc';

export function createCursorMesh(send: (message: MeshMessage) => void) {
  const mesh = createPeerMesh({
    slots: [{ name: 'mic', kind: 'audio' }],
    send,
    onDataMessage: (peerId, label, data) => {
      if (label === 'cursor' && typeof data === 'string') console.log(peerId, data);
    },
  });

  function openCursor(peerId: string) {
    return mesh.openDataChannel(peerId, 'cursor', { ordered: false, maxRetransmits: 0 });
  }

  return { mesh, openCursor };
}
```

- `openDataChannel(peerId, label, init?)` abre um canal num link que já existe. Devolve
  `null` se não há link para `peerId`, se a mesh parou ou se a conexão não implementa
  `createDataChannel`. `init` (`WebRtcDataChannelInit`) aceita `ordered`,
  `maxPacketLifeTime`, `maxRetransmits`, `protocol`, `negotiated` e `id`.
- `onDataChannel(peerId, channel)` avisa quando o **outro lado** abriu um canal.
- `onDataMessage(peerId, label, data)` recebe as mensagens de todo canal aberto por
  `openDataChannel` ou aceito em `onDataChannel`.

!!! tip "Espere o `open`"
    Um canal próprio volta em `readyState: "connecting"`. Envie só depois do `open` (use
    `channel.onopen` ou confira `readyState === "open"`). `sendData` não precisa disso:
    ele enfileira.

### `BOOTSTRAP_DATA_CHANNEL_LABEL`: por que o peer web precisa filtrar

Um canal de dados só funciona se a oferta inicial tiver a seção SCTP. Se só a mídia
foi negociada, abrir um canal depois exige renegociar, e no lado que **responde** essa
renegociação trava (a mesh só oferece do lado `offerer`). Para evitar isso, o lado que
oferece cria, dentro do `addPeer`, um canal escondido com o rótulo
`BOOTSTRAP_DATA_CHANNEL_LABEL` (`"__tempest_bootstrap__"`). Assim a seção SCTP já vai na
primeira oferta e qualquer lado pode abrir canais depois, sem renegociar.

Esse é também o canal compartilhado de `sendData`/`broadcast`/`onData`. Ele nunca chega
no `onDataChannel`. Um peer **web** que responde a uma oferta deste SDK com o próprio
código (um `RTCPeerConnection` cru, por exemplo) vai recebê-lo no `ondatachannel`: ou o
filtra, para não tratá-lo como um canal da aplicação, ou escuta nele o que a mesh manda
por `sendData`:

```ts
const BOOTSTRAP_DATA_CHANNEL_LABEL = '__tempest_bootstrap__';

export function watchChannels(pc: RTCPeerConnection, onChannel: (channel: RTCDataChannel) => void) {
  pc.ondatachannel = (event) => {
    if (event.channel.label === BOOTSTRAP_DATA_CHANNEL_LABEL) return;
    onChannel(event.channel);
  };
}
```

## Medindo o link

### `useLinkStats`

Amostra a vazão, a resolução e o round trip de uma conexão:

```tsx
import { Text } from 'react-native';

import { useLinkStats, type PeerMesh } from 'tempest-react-native-sdk/webrtc';

export function LinkBadge({ mesh, peerId }: { mesh: PeerMesh; peerId: string }) {
  const stats = useLinkStats(mesh.getConnection(peerId), { intervalMs: 2000 });
  if (!stats) return <Text>medindo…</Text>;
  return (
    <Text>
      {stats.kbps} kbps · {stats.rttMs ?? '—'} ms · {stats.width}x{stats.height}@{stats.fps}
      {stats.relayed ? ' · TURN' : ''}
    </Text>
  );
}
```

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `intervalMs` | `number` | `2000` | Intervalo entre amostras (ms). |
| `pauseWhenHidden` | `boolean` | `true` | Para de medir com o app fora do primeiro plano (só a medição para, não a chamada). |
| `kind` | `LinkStatsKind` | `'video'` | O que a vazão soma: `'video'`, `'audio'` ou `'all'`. |

Retorna `LinkStats | null` (`null` antes da primeira amostra). Só amostra enquanto a
conexão está `"connected"`; ao voltar de uma pausa, zera a base da taxa.
O mesmo hook também é exportado por `tempest-react-native-sdk/hooks`.

!!! info "Diferença do web"
    "Oculto" é lido do `AppState` (`background` e, no iOS, `inactive`) em vez da Page
    Visibility API.
    O SDK não traz o `react-native-webrtc`: a conexão é tipada só por `getStats()` +
    `connectionState`, então passe a do módulo WebRTC que o app instalou.

`LinkStats` traz:

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `kbps` | `number` | Vazão de saída desde a amostra anterior. |
| `width`, `height`, `fps` | `number` | Do maior stream enviado. |
| `rttMs` | `number \| null` | Round trip do par de candidatos que carrega o link. |
| `availableKbps` | `number \| null` | Uplink que o transporte estima para o caminho. |
| `limitedBy` | `RTCQualityLimitationReason \| null` | O que está segurando a imagem (`"bandwidth"`, `"cpu"`...). |
| `relayed` | `boolean` | Se o link passa por um relay TURN. |

### Na mesh: opção `stats`

Para medir **todos** os links, peça à mesh: ela mantém um sampler por conexão num
timer só e preenche `MeshPeer.stats`:

```tsx
import { createPeerMesh, type MeshMessage } from 'tempest-react-native-sdk/webrtc';

export function createMeasuredMesh(send: (message: MeshMessage) => void) {
  return createPeerMesh({
    slots: [{ name: 'cam', kind: 'video' }],
    send,
    stats: {
      intervalMs: 3000,
      kind: 'all',
      onStats: (peerId, stats) => console.log(peerId, stats.kbps, stats.limitedBy),
    },
  });
}
```

!!! warning
    Com `stats`, `onPeers` dispara a cada intervalo (o valor novo cai em
    `MeshPeer.stats`). Não peça medição se a tela não mostra nada dela.

### Fora do React: `createLinkStatsSampler` e os leitores

`createLinkStatsSampler({ kind })` devolve `{ read(report), sample(connection), reset() }`.
Use **um sampler por conexão**: a taxa é uma diferença entre leituras, e um sampler
compartilhado subtrai o contador de uma conexão do de outra. Chame `reset()` depois
de um ICE restart, reconexão ou pausa.

```tsx
import {
  createLinkStatsSampler,
  readAvailableOutgoingKbps,
  readQualityLimitation,
  readRelayed,
  readRoundTripMs,
  type WebRtcPeerConnectionLike,
} from 'tempest-react-native-sdk/webrtc';

export function watchLink(connection: WebRtcPeerConnectionLike) {
  const sampler = createLinkStatsSampler({ kind: 'video' });
  const timer = setInterval(async () => {
    const report = await connection.getStats();
    const stats = sampler.read(report);
    console.log(stats.kbps, readRoundTripMs(report), readAvailableOutgoingKbps(report));
    if (readQualityLimitation(report) === 'cpu') console.log('CPU limitando a imagem');
    if (readRelayed(report)) console.log('link via TURN');
  }, 2000);
  return () => clearInterval(timer);
}
```

## Qualidade e degradação

### `applyQuality`: a sala divide o uplink

```tsx
import type { PeerMesh } from 'tempest-react-native-sdk/webrtc';

export async function applyCallQuality(mesh: PeerMesh) {
  await mesh.applyQuality({
    video: { cam: 1200 },
    audio: { mic: 32_000 },
    uplinkBudgetKbps: 4000,
    minVideoKbps: 300,
    maxFramerate: 30,
    degradationPreference: 'maintain-framerate',
    fluidFloorKbps: 900,
  });
}
```

Cada peer envia **uma cópia de tudo por participante**, então um teto confortável num
1↔1 satura o uplink com quatro pessoas. `MeshQuality`:

| Campo | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `video` | `Record<string, number \| null>` | — | Teto por slot de vídeo, em **kbps**. `null` = sem teto. Dividido pelo tamanho da sala. |
| `audio` | `Record<string, number>` | — | Teto por slot de áudio, em **bps**. Nunca dividido. |
| `maxFramerate` | `number` | — | Teto de quadros em toda codificação de vídeo. |
| `degradationPreference` | `RTCDegradationPreference` | — | O que o encoder sacrifica primeiro. |
| `degradationAnchor` | `string` | — | Slot de vídeo que decide se `maintain-framerate` ainda vale. Sem ele, decide o maior teto. |
| `uplinkBudgetKbps` | `number` | `6000` | Uplink total a dividir entre os peers. |
| `minVideoKbps` | `number` | `300` | Piso de cada slot de vídeo depois da divisão. |
| `fluidFloorKbps` | `number` | `900` | Abaixo disso, `maintain-framerate` vira `maintain-resolution`. |

A mesh guarda **o que foi pedido**: quando a sala esvazia (inclusive por
`removePeer`), a qualidade volta sozinha.

### `scaleForRoom` e `resolveDegradation`

As duas funções puras por trás do `applyQuality`, exportadas para o app derivar o
tamanho da captura do orçamento **dividido** (capturar 1080p para uma sala de quatro é
capturar pixels que não há bits para enviar):

```tsx
import { resolveDegradation, scaleForRoom, type MeshQuality } from 'tempest-react-native-sdk/webrtc';

const asked: MeshQuality = {
  video: { cam: 2500 },
  degradationPreference: 'maintain-framerate',
};

export function captureHeightFor(peerCount: number): number {
  const effective = scaleForRoom(asked, peerCount);
  const camKbps = effective.video?.cam ?? 2500;
  const preference = resolveDegradation(asked, effective);
  console.log(preference);
  return camKbps >= 1500 ? 720 : 480;
}
```

- `scaleForRoom(quality, peers)` não divide nada com até 1 peer; acima disso divide os
  tetos de vídeo por `uplinkBudgetKbps / peers`, respeitando `minVideoKbps`. Nunca muta
  a entrada.
- `resolveDegradation(asked, effective)` devolve a preferência a aplicar: mantém
  `maintain-framerate` enquanto o orçamento passa de `fluidFloorKbps`, troca para
  `maintain-resolution` abaixo, e devolve `undefined` se nada foi pedido.

## Opus e bitrate

### `tuneOpus` e `setTunedLocalDescription`

`tuneOpus(sdp, profiles)` reescreve a linha `fmtp` do Opus por m-line de áudio
(índice `0`, `1`... ou `mid`), ou de todas com um perfil único.
`setTunedLocalDescription(connection, description, profiles)` aplica o SDP reescrito
e, se a engine recusar, volta ao original: devolve `"tuned"` ou `"original"`. Na mesh,
encaixe pelo `setLocalDescription`:

```tsx
import {
  createPeerMesh,
  setTunedLocalDescription,
  type MeshMessage,
  type OpusProfile,
} from 'tempest-react-native-sdk/webrtc';

const VOICE: OpusProfile = { maxAverageBitrate: 32_000, fec: true, dtx: true, stereo: false };

export function createVoiceMesh(send: (message: MeshMessage) => void) {
  return createPeerMesh({
    slots: [{ name: 'mic', kind: 'audio' }],
    send,
    setLocalDescription: (connection, description) =>
      setTunedLocalDescription(connection, description, { 0: VOICE }),
  });
}
```

| Campo de `OpusProfile` | Vira | Para quê |
| --- | --- | --- |
| `maxAverageBitrate` | `maxaveragebitrate` | Teto pedido ao encoder **remoto** (o que recebemos). |
| `maxPlaybackRate` | `maxplaybackrate` | Maior taxa de amostragem que vale decodificar. |
| `stereo` | `stereo` e `sprop-stereo` | Dois canais nas duas direções. |
| `fec` | `useinbandfec` | Reconstrói pacote perdido: salva fala, borra música. |
| `dtx` | `usedtx` | Para de transmitir no silêncio: errado para música. |
| `cbr` | `cbr` | Bitrate constante. |
| `extra` | o que você escrever | Chave `fmtp` não modelada. |

### `setSenderBitrate`

A outra metade: o perfil Opus diz o que queremos **receber**; o
`setSenderBitrate(sender, maxBitrate)` limita o que **enviamos** (em bps, `null` tira o
teto). Devolve `false` quando a engine recusa, e a chamada segue sem teto. A mesh já o
usa no `applyQuality`; chame à mão só sobre um sender que você gerencia.

## Recapitulando

- Instale `react-native-webrtc` + `@config-plugins/react-native-webrtc`, adicione o
  plugin e use **development build**: no Expo Go nada disso abre.
- `isWebRtcAvailable()` para esconder a chamada; `WebRtcUnavailableError` para tratar
  com `instanceof`.
- `useUserMedia` captura, `MediaStreamView` desenha, `stopMediaStream` libera.
- `createPeerMesh` cuida da sala; a sinalização (`send`/`accept`) é sua, quem chega
  depois oferece, e `setLocalTrack(slot, null)` muta sem renegociar.
- `onState` passa por `reconnecting` (`"ice_disconnected"`) e `failed` (o `peerId`);
  `onNotice("link_failed")` avisa cada link que caiu.
- Mensagens com `sendData`/`broadcast`/`onData` no canal compartilhado; canais próprios
  com `openDataChannel`/`onDataChannel`/`onDataMessage`; um peer web filtra (ou escuta)
  `BOOTSTRAP_DATA_CHANNEL_LABEL`.
- `useLinkStats` ou a opção `stats` medem; `applyQuality` divide o uplink com piso.
- Sinalização por [WebSocket](websocket.md); áudio fora de chamada em [Áudio](audio.md).
