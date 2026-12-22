# Câmera e leitura de códigos

Esta página cobre dois subpaths:

- `tempest-react-native-sdk/camera`: pré-visualização ao vivo (`CameraPreview`), leitor de
  códigos pronto (`BarcodeScanner`), leitura de permissão (`useMediaPermission`) e os
  *adapters* de captura de foto (o real e o mock para testes). 📷
- `tempest-react-native-sdk/capture`: helpers puros de código de barras (nomes de formato,
  normalização de leituras).

```tsx
import { BarcodeScanner, CameraPreview, useMediaPermission } from 'tempest-react-native-sdk/camera';
import { normalizeBarcode, type BarcodeScanResult } from 'tempest-react-native-sdk/capture';
```

Para tirar uma foto ou escolher da galeria, o hook é o `useCamera` de
`tempest-react-native-sdk/hooks`, que usa o adapter desta página.

## Instale as peers

```bash
npx expo install expo-camera
```

| Parte | Peer | Observação |
| --- | --- | --- |
| `CameraPreview`, `BarcodeScanner`, `useMediaPermission` | `expo-camera` | Opcional; instale se usar. |
| `createExpoImagePickerAdapter` / `useCamera` | `expo-image-picker` | Já é peer obrigatória do SDK. Carregada só no primeiro uso. |
| `createMockCameraAdapter` | — | JavaScript puro. |
| `/capture` | — | Só usa **tipos** do `expo-camera`; não carrega nada nativo. |

Declare os textos de permissão nos plugins do `app.json`:

```json title="app.json"
{
  "expo": {
    "plugins": [
      [
        "expo-camera",
        {
          "cameraPermission": "Permita que $(PRODUCT_NAME) acesse sua câmera para tirar fotos e escanear códigos.",
          "microphonePermission": false,
          "recordAudioAndroid": false
        }
      ],
      [
        "expo-image-picker",
        {
          "photosPermission": "Permita que $(PRODUCT_NAME) acesse sua biblioteca de fotos para selecionar imagens.",
          "cameraPermission": "Permita que $(PRODUCT_NAME) acesse sua câmera para capturar imagens."
        }
      ]
    ]
  }
}
```

!!! note "Expo Go ou development build"
    `expo-camera` e `expo-image-picker` são módulos do Expo SDK e rodam no Expo Go que os
    traz. Os textos de permissão do `app.json` só entram num *development build* ou build de
    loja (`npx expo run:android|ios` ou
    `npx eas-cli@latest build --profile development`).

!!! warning "Simulador do iOS não tem câmera"
    No simulador do iOS (e num browser sem câmera) `CameraPreview` mostra o estado
    "Câmera indisponível" ou o seu `fallback`. Teste leitura de código num aparelho real ou
    no emulador Android com câmera virtual.

## `CameraPreview`

Pré-visualização ao vivo com o fluxo de permissão embutido. O componente decide sozinho o
que mostrar:

| Situação | O que aparece |
| --- | --- |
| Sem `expo-camera` (ou sem câmera) | `fallback`, ou um `EmptyState` com `unavailableTitle` / `unavailableDescription`. |
| Lendo a permissão | "Verificando câmera..." |
| Permissão não pedida ou negada | `EmptyState` com o botão **Permitir câmera**. |
| Bloqueada (o sistema não pergunta mais) | `EmptyState` com **Abrir Configurações**. |
| `active={false}` ou app em segundo plano | "Câmera pausada" (a câmera é liberada). |
| Concedida e ativa | A câmera, com o `overlay` por cima. |

A permissão é relida sempre que o app volta ao primeiro plano, onde cai uma mudança feita
nos Ajustes.

```tsx
import { useState } from 'react';
import { View } from 'react-native';

import { CameraPreview } from 'tempest-react-native-sdk/camera';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

export function TicketScanner() {
  const [active, setActive] = useState(true);
  const [last, setLast] = useState<string | null>(null);

  return (
    <View style={{ flex: 1 }}>
      <CameraPreview
        active={active}
        enableBarcodeScanner
        barcodeTypes={['qr']}
        onBarcodeScanned={({ data }) => {
          setLast(data);
          setActive(false);
        }}
        overlay={<ThemedText>Aponte para o QR do ingresso</ThemedText>}
        style={{ flex: 1 }}
      />
      {last ? <ThemedText>Lido: {last}</ThemedText> : null}
      <Button label="Ler outro" onPress={() => setActive(true)} />
    </View>
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `active` | `boolean` | `true` | Liga a câmera. `false` libera o dispositivo sem desmontar. |
| `facing` | `'back' \| 'front'` | `'back'` | Qual câmera. |
| `enableBarcodeScanner` | `boolean` | `false` | Liga a leitura de códigos. |
| `barcodeTypes` | `string[]` | QR | Tipos do `expo-camera` (`'qr'`, `'ean13'`, `'code128'`...). Veja `toExpoBarcodeTypes`. |
| `onBarcodeScanned` | `(result: CameraBarcodeResult) => void` | — | Cada leitura, no máximo uma a cada 800 ms. |
| `overlay` | `ReactNode` | — | Desenhado sobre a câmera (moldura, dica). |
| `enableTorch` | `boolean` | `false` | Liga a lanterna enquanto a câmera está ativa. |
| `fallback` | `ReactNode` | — | No lugar do estado "Câmera indisponível" (ex.: campo para digitar). |
| `unavailableTitle` | `string` | `"Câmera indisponível"` | Título do estado indisponível. |
| `unavailableDescription` | `string` | texto PT-BR | Descrição do estado indisponível. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

`CameraBarcodeResult` é o formato cru do `expo-camera`: `{ type, data, bounds?,
cornerPoints? }`. Para o formato do web, passe por `normalizeBarcode` ou use o
`BarcodeScanner`.

!!! warning "Textos fixos em PT-BR"
    Os estados de permissão ("Permitir câmera", "Abrir Configurações", "Câmera pausada")
    não têm prop nem `locale`; só o estado indisponível pode ser trocado. Para outro
    idioma, trate a permissão antes com `useMediaPermission` e mostre o `CameraPreview` só
    quando ela estiver concedida.

## `BarcodeScanner`

Leitor pronto em cima do `CameraPreview`: moldura com proporção fixa, botão de lanterna,
status anunciado ao leitor de tela e supressão de leituras repetidas. Devolve o resultado
no formato do web (`BarcodeScanResult`).

```tsx
import { useState } from 'react';

import { BarcodeScanner } from 'tempest-react-native-sdk/camera';
import { type BarcodeScanResult } from 'tempest-react-native-sdk/capture';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

export function ProductLookup() {
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<BarcodeScanResult | null>(null);

  if (!scanning) {
    return (
      <>
        {result ? <ThemedText>{result.format}: {result.rawValue}</ThemedText> : null}
        <Button label="Ler código" onPress={() => setScanning(true)} />
      </>
    );
  }

  return (
    <BarcodeScanner
      formats={['ean_13', 'qr_code']}
      onScan={(scan) => {
        setResult(scan);
        setScanning(false);
      }}
      footer="Centralize o código na moldura."
      unsupported={<ThemedText>Câmera indisponível: digite o código.</ThemedText>}
    />
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `onScan` | `(result: BarcodeScanResult) => void` | — | Cada leitura aceita. Obrigatório. |
| `formats` | `readonly BarcodeFormat[]` | `['qr_code', 'ean_13', 'code_128']` | Simbologias, com os nomes do web. |
| `paused` | `boolean` | `false` | Para de ler sem liberar a câmera. |
| `repeatDelayMs` | `number` | `2500` | Ignora o mesmo valor de novo por esse tempo. |
| `torch` | `boolean` | `true` | Mostra o botão de lanterna. |
| `aspectRatio` | `number` | `4 / 3` | Proporção da moldura. |
| `locale` | `'pt-BR' \| 'en'` | `'pt-BR'` | Idioma do status e da lanterna. |
| `footer` | `ReactNode` | — | Abaixo da moldura. |
| `unsupported` | `ReactNode` | — | No lugar da câmera quando não há uma. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

Aceita também as demais `ViewProps`.

!!! tip "Monte só quando o usuário pedir"
    Montar o `BarcodeScanner` pede a câmera. Mostre-o depois de um toque em "Ler código",
    como no exemplo, e não numa tela que só o contém.

!!! info "Diferença do web"
    A decodificação é do `expo-camera` (ML Kit no Android, Vision no iOS), então `detector`
    e `intervalMs` não existem: o leitor nativo empurra as leituras em vez de ser
    consultado. `onError` também não existe (não há erro por quadro). O botão de lanterna
    aparece sempre que `torch` é `true`, porque o `expo-camera` não informa se a lente tem
    lâmpada. `boundingBox` é `{ x, y, width, height }`, não um `DOMRectReadOnly`.

## `useMediaPermission`

Lê a permissão de câmera ou microfone **sem abrir o pedido do sistema**, para a tela
explicar antes de pedir:

```tsx
import { Linking, View } from 'react-native';

import { useMediaPermission } from 'tempest-react-native-sdk/camera';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

export function CameraGate({ onContinue }: { onContinue: () => void }) {
  const { state } = useMediaPermission('camera');

  if (state === 'granted') {
    return <Button label="Abrir câmera" onPress={onContinue} />;
  }
  if (state === 'denied') {
    return (
      <View>
        <ThemedText>O acesso à câmera foi bloqueado.</ThemedText>
        <Button label="Abrir Ajustes" onPress={() => void Linking.openSettings()} />
      </View>
    );
  }
  return (
    <View>
      <ThemedText>Usamos a câmera só para ler o QR Code do pedido.</ThemedText>
      <Button label="Continuar" onPress={onContinue} />
    </View>
  );
}
```

| Retorno | Tipo | Descrição |
| --- | --- | --- |
| `state` | `'unknown' \| 'prompt' \| 'granted' \| 'denied'` | Estado atual. |
| `supported` | `boolean` | Se o estado pôde ser lido. |
| `refresh` | `() => void` | Lê de novo. |

`'prompt'` inclui a primeira recusa do Android, quando o sistema ainda pergunta de novo.
`'denied'` é a recusa permanente: só os Ajustes resolvem. O estado é relido quando o app
volta ao primeiro plano (não há evento de mudança no native).

!!! tip "Tela de permissão pronta"
    O `PermissionPage` de `/screens` já faz esse fluxo completo; veja
    [Páginas prontas](../tutorial/pages.md).

## Fotos: adapters e `useCamera`

Tirar foto e escolher da galeria passam por um `CameraAdapter`. O `TempestProvider` usa
`createExpoImagePickerAdapter()` por padrão, e o hook `useCamera` (de
`tempest-react-native-sdk/hooks`) lê o adapter do provider:

```tsx
import { Image, View } from 'react-native';

import { useCamera } from 'tempest-react-native-sdk/hooks';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

export function ProfilePhoto() {
  const camera = useCamera();

  return (
    <View>
      {camera.lastCapture ? (
        <Image source={{ uri: camera.lastCapture.uri }} style={{ width: 96, height: 96 }} />
      ) : null}
      {camera.error ? <ThemedText>{camera.error}</ThemedText> : null}
      <Button
        label="Tirar foto"
        disabled={camera.isCapturing}
        onPress={() => void camera.capturePhoto({ facing: 'front', allowsEditing: true, aspect: [1, 1], quality: 0.8 })}
      />
      <Button label="Escolher da galeria" variant="secondary" onPress={() => void camera.pickFromLibrary()} />
    </View>
  );
}
```

`CameraCaptureOptions`: `facing` (`'back' | 'front'`), `quality` (`0`–`1`),
`allowsEditing`, `aspect` (`[largura, altura]`) e `base64`. O resultado (`CapturedMedia`)
tem `uri` e, quando a plataforma informa, `width`, `height`, `mimeType`, `fileSize` e
`base64`. Cancelar resolve `null`.

O adapter vem do argumento (`useCamera(adapter)`), depois do `CameraContext` e por fim do
adapter padrão sobre `expo-image-picker`. O hook devolve:

| Campo | Descrição |
| --- | --- |
| `status` | `'undetermined' \| 'granted' \| 'denied' \| 'blocked'` |
| `isAvailable` / `isCapturing` | Câmera existe / captura em andamento. |
| `error` | Mensagem da última falha, ou `null`. |
| `lastCapture` | O último `CapturedMedia`, ou `null`. |
| `capturePhoto(options?)` / `pickFromLibrary(options?)` | Resolvem com a mídia, ou `null` se cancelado/falhou. |
| `requestPermission()` / `refreshStatus()` / `openSettings()` | Fluxo de permissão. |
| `clearCapture()` | Limpa `lastCapture` e `error`. |

Os métodos nunca rejeitam: a falha vai para `error`. Com `status === 'blocked'`, ofereça
um botão que chame `camera.openSettings()`.

!!! tip "`CameraContext`: um adapter para a árvore toda"
    `CameraContext` (de `tempest-react-native-sdk/hooks`) injeta um adapter sem passar pelo
    `TempestProvider` — útil em teste:
    `<CameraContext.Provider value={createMockCameraAdapter()}>`.

### `createExpoImagePickerAdapter`

O adapter real, sobre o `expo-image-picker` (carregado só no primeiro uso). Os métodos do
`CameraAdapter`:

| Método | Descrição |
| --- | --- |
| `isAvailable()` | Se o módulo carrega e responde. |
| `getPermissionStatus()` / `requestPermission()` | `'undetermined' \| 'granted' \| 'denied' \| 'blocked'`. |
| `openSettings()` | Abre os Ajustes do app. |
| `capturePhoto(options?)` | Pede a permissão se preciso e abre a câmera. |
| `pickFromLibrary(options?)` | Pede a permissão da galeria se preciso e abre a galeria. |

`mapExpoPermissionStatus(response)` converte uma resposta de permissão do Expo nesses
quatro estados (`canAskAgain: false` vira `'blocked'`).

!!! warning "Erros são `Error` com mensagem"
    Permissão negada ou bloqueada e módulo ausente lançam `Error` comum (mensagens em
    inglês, ex.: `"Camera permission is blocked. Open settings to enable access."`), sem
    classe própria. O `useCamera` captura e coloca a mensagem em `camera.error`; decida o
    que mostrar pelo `camera.status` (`'blocked'` → ofereça `openSettings`), não pelo
    texto.

### `createMockCameraAdapter`: testes e simulador

Um adapter determinístico, sem módulo nativo. Troque o adapter no `TempestProvider`:

```tsx
import type { ReactNode } from 'react';

import { TempestProvider } from 'tempest-react-native-sdk';
import { createExpoImagePickerAdapter, createMockCameraAdapter } from 'tempest-react-native-sdk/camera';

const camera = process.env.EXPO_PUBLIC_FAKE_CAMERA === '1'
  ? createMockCameraAdapter({ initialStatus: 'granted' })
  : createExpoImagePickerAdapter();

export function AppProvidersWithCamera({ children }: { children: ReactNode }) {
  return <TempestProvider camera={camera}>{children}</TempestProvider>;
}
```

Em teste, o `renderWithTempestProviders` de `/testing` já usa um mock; passe o seu em
`providers.camera` para simular outro cenário:

```tsx
import { fireEvent, screen } from '@testing-library/react-native';

import { createMockCameraAdapter } from 'tempest-react-native-sdk/camera';
import { renderWithTempestProviders } from 'tempest-react-native-sdk/testing';

import { ProfilePhoto } from '../ProfilePhoto';

test('mostra erro quando a permissão está bloqueada', async () => {
  const camera = createMockCameraAdapter({ initialStatus: 'blocked' });
  await renderWithTempestProviders(<ProfilePhoto />, { providers: { camera } });

  fireEvent.press(screen.getByText('Tirar foto'));

  expect(await screen.findByText(/blocked/)).toBeTruthy();
});
```

`MockCameraAdapterConfig`:

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `available` | `boolean` | `true` | `false` faz `capturePhoto` lançar e `requestPermission` devolver `'denied'`. |
| `initialStatus` | `CameraPermissionStatus` | `'undetermined'` | Estado inicial da permissão. |
| `mockMedia` | `CapturedMedia` | JPEG 1080 × 1440 em `mock://...` | O que a captura devolve. |
| `cancelNext` | `boolean` | `false` | A próxima captura (ou galeria) resolve `null`, como um cancelamento. |

!!! note "O mock simplifica a permissão"
    `capturePhoto` com `'undetermined'` concede sozinho, e `pickFromLibrary` ignora
    disponibilidade e permissão. Para testar a recusa da galeria, escreva um adapter
    próprio que implemente `CameraAdapter`.

Mais sobre testes: [Testes com Jest](../advanced/testing.md).

## `/capture`: helpers de código de barras

Funções puras, sem módulo nativo, para quem lê códigos por conta própria (com o
`CameraView` do `expo-camera`, por exemplo):

```tsx
import { normalizeBarcode, toExpoBarcodeTypes } from 'tempest-react-native-sdk/capture';

export const types = toExpoBarcodeTypes(['qr_code', 'ean_13']);

export const result = normalizeBarcode({
  type: 'org.iso.QRCode',
  data: '00020126580014br.gov.bcb.pix...',
  bounds: { origin: { x: 0, y: 0 }, size: { width: 0, height: 0 } },
});
```

| Símbolo | Descrição |
| --- | --- |
| `BarcodeFormat` | Nomes do web: `'qr_code'`, `'ean_13'`, `'code_128'`, `'pdf417'`... e `'unknown'`. |
| `ALL_BARCODE_FORMATS` | Todos os formatos. |
| `DEFAULT_BARCODE_FORMATS` | `['qr_code', 'ean_13', 'code_128']`: Pix, varejo e etiquetas. |
| `toExpoBarcodeTypes(formats?)` | Converte para os `barcodeTypes` do `expo-camera` (`'qr'`, `'ean13'`...), sem repetição; `'unknown'` é descartado. |
| `normalizeBarcode(raw, known?)` | Converte uma leitura crua (do `expo-camera` ou no formato do web) em `BarcodeScanResult`. |

`normalizeBarcode` entende o `type` do Android (`"qr"`) e do iOS (`"org.iso.QRCode"`),
transforma um `bounds` vazio em `boundingBox: null` e um formato desconhecido (ou fora de
`known`) em `'unknown'`. No exemplo acima, o resultado é
`{ rawValue: '0002...', format: 'qr_code', boundingBox: null, cornerPoints: [] }`.

`BarcodeScanResult`: `rawValue`, `format`, `boundingBox` (`BarcodeBox | null`) e
`cornerPoints` (`BarcodePoint[]`). `DetectedBarcodeLike` é o tipo de entrada aceito.

!!! tip "Pix lido da câmera"
    Um QR Pix chega em `rawValue`; passe-o para o `parsePixPayload` de `/br` para extrair
    chave, valor e beneficiário.

## Recapitulando

- `expo-camera` para `CameraPreview`, `BarcodeScanner` e `useMediaPermission`;
  `expo-image-picker` (já obrigatória) para fotos.
- `CameraPreview` cuida da permissão e pausa em segundo plano; `active={false}` libera a
  câmera.
- `BarcodeScanner` devolve o resultado no formato do web e suprime repetições.
- `useMediaPermission` lê sem pedir; `'denied'` pede o caminho dos Ajustes.
- Fotos via `useCamera` + adapter; `createMockCameraAdapter` em teste e simulador.
- `/capture` normaliza leituras sem módulo nativo.
