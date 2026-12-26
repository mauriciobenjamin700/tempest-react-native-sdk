# Câmera e leitura de códigos

Esta página cobre dois subpaths:

- `tempest-react-native-sdk/camera`: pré-visualização ao vivo (`CameraPreview`, com
  captura de foto e medidor de luz), leitor de
  códigos pronto (`BarcodeScanner`), leitura de permissão (`useMediaPermission`) e os
  *adapters* de captura de foto (o real e o mock para testes). 📷
- `tempest-react-native-sdk/capture`: helpers puros de código de barras (nomes de formato,
  normalização de leituras).

```tsx
import { BarcodeScanner, CameraPreview, useMediaPermission } from 'tempest-react-native-sdk/camera';
import { normalizeBarcode, type BarcodeScanResult } from 'tempest-react-native-sdk/capture';
```

Para tirar uma foto ou escolher da galeria, o hook é o `useCamera` de
`tempest-react-native-sdk/hooks`, que usa o adapter desta página e abre a câmera do sistema.
Para fotografar a partir do seu próprio preview (moldura, overlay), use a `ref` do
`CameraPreview` ([Tirar foto pelo preview](#tirar-foto-pelo-preview)).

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
| `flash` | `'off' \| 'on' \| 'auto'` | `'off'` | Flash do `takePicture`, só no momento da captura. |
| `fallback` | `ReactNode` | — | No lugar do estado "Câmera indisponível" (ex.: campo para digitar). |
| `unavailableTitle` | `string` | `"Câmera indisponível"` | Título do estado indisponível. |
| `unavailableDescription` | `string` | texto PT-BR | Descrição do estado indisponível. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |
| `ref` | `Ref<CameraPreviewHandle>` | — | `takePicture`, `measureLight` e `isReady` ([abaixo](#tirar-foto-pelo-preview)). |
| `onLightLevel` | `(reading: CameraLightReading) => void` | — | Liga o medidor de luz periódico ([abaixo](#medir-a-luz-do-ambiente)). |
| `lightMeter` | `CameraLightMeterOptions` | — | Ajustes do medidor de luz. |
| `labels` | `Partial<CameraPreviewLabels>` | — | Textos dos estados: `blockedTitle`, `blockedDescription`, `openSettings`, `permissionTitle`, `permissionDescription`, `allow`, `checking`, `paused`. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma dos estados (`tempest.cameraPreview.*`). Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `labels` | `Partial<BarcodeScannerLabels>` | — | `paused`, `hint`, `found` (`{value}`), `torchOn`, `torchOff` (`tempest.barcodeScanner.*`). O `locale` também vai para o `CameraPreview`. |

`CameraBarcodeResult` é o formato cru do `expo-camera`: `{ type, data, bounds?,
cornerPoints? }`. Para o formato do web, passe por `normalizeBarcode` ou use o
`BarcodeScanner`.

!!! info "Idioma dos estados"
    Os estados ("Permitir câmera", "Abrir Configurações", "Câmera pausada"...) seguem o
    `I18nProvider` (chaves `tempest.cameraPreview.*`). `locale` fixa o idioma; `labels`,
    `unavailableTitle` e `unavailableDescription` vencem os dois.

### Tirar foto pelo preview

Passe uma `ref` para chegar ao `CameraPreviewHandle` e chame `takePicture`. A foto usa a prop
`flash`, aplicada só na captura; `enableTorch` continua sendo a lâmpada que fica acesa
durante o preview.

```tsx
import { useRef, useState } from 'react';
import { Image, View } from 'react-native';

import {
  CameraCaptureError,
  CameraPreview,
  type CameraFlashMode,
  type CameraPicture,
  type CameraPreviewHandle,
} from 'tempest-react-native-sdk/camera';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

export function DocumentPhoto() {
  const camera = useRef<CameraPreviewHandle>(null);
  const [flash, setFlash] = useState<CameraFlashMode>('auto');
  const [photo, setPhoto] = useState<CameraPicture | null>(null);
  const [error, setError] = useState<string | null>(null);

  const shoot = async () => {
    try {
      setPhoto(await camera.current!.takePicture({ quality: 0.8 }));
    } catch (caught) {
      if (caught instanceof CameraCaptureError && caught.code === 'not-ready') {
        setError('Espere a câmera abrir.');
        return;
      }
      setError('Não foi possível tirar a foto.');
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <CameraPreview ref={camera} flash={flash} style={{ flex: 1 }} />
      <Button label={`Flash: ${flash}`} onPress={() => setFlash(flash === 'auto' ? 'off' : 'auto')} />
      <Button label="Tirar foto" onPress={() => void shoot()} />
      {error ? <ThemedText>{error}</ThemedText> : null}
      {photo ? <Image source={{ uri: photo.uri }} style={{ width: 96, height: 128 }} /> : null}
    </View>
  );
}
```

| `CameraPreviewHandle` | Descrição |
| --- | --- |
| `takePicture(options?)` | Resolve com `CameraPicture` (`uri`, `width`, `height`, `base64?`, `exif?`). |
| `measureLight()` | Uma leitura de luz (veja abaixo). |
| `isReady()` | `true` quando o preview está ao vivo e o `onCameraReady` já disparou. |

`CameraTakePictureOptions`: `quality` (`0`–`1`, padrão `1`), `base64` (padrão `false`),
`exif` (padrão `false`) e `shutterSound` (padrão `true`).

Toda falha rejeita com `CameraCaptureError`; decida pelo `code`:

| `code` | Quando |
| --- | --- |
| `not-ready` | Preview ainda não está ao vivo (`onCameraReady` não disparou, permissão sendo lida), `active={false}` ou app em segundo plano. |
| `unavailable` | Sem `expo-camera`, sem câmera, ou o preview não abriu (`onMountError`, mensagem incluída). |
| `permission` | Permissão de câmera não concedida: o preview está mostrando o estado de permissão. |
| `permission-blocked` | Só nos adapters de foto (abaixo): permissão recusada de vez; só os Ajustes liberam. O `CameraPreview` reporta toda recusa como `permission`. |
| `capture-failed` | A captura nativa falhou; o erro original fica em `cause`. |
| `flash-active` | Só `measureLight`: flash diferente de `'off'` ou lanterna ligada. |
| `no-exposure-data` | Só `measureLight`: a captura não traz EXIF de exposição (web). |

As capturas são serializadas: um segundo `takePicture` (ou uma leitura de luz) espera o
primeiro, porque o iOS recusa duas capturas ao mesmo tempo.

!!! info "O que a plataforma faz com a foto"
    - **Orientação:** o SDK nunca liga `skipProcessing`, então a plataforma gira a foto
      para a orientação do aparelho. Exceção no Android: com `exif: true`, o `expo-camera`
      mantém os pixels na orientação do sensor e grava a rotação na tag EXIF `Orientation`
      (`width`/`height` vêm na orientação do sensor). O `Image` do React Native respeita a
      tag; se for mandar os bytes para um servidor, deixe `exif` desligado ou gire lá.
    - **Resolução:** o iOS captura no maior tamanho que a câmera suporta e recorta na
      proporção do preview. O Android usa o tamanho padrão do CameraX para a proporção do
      preview.
    - **Arquivo:** o `uri` fica no cache do app (pasta `Camera/`) e o sistema pode apagá-lo.
      Copie (com `expo-file-system`) para guardar. No web, `uri` é um data URI.
    - **Flash:** `'on'` dispara em toda captura; `'auto'` quando a câmera acha que está
      escuro. O modo `'screen'` do `expo-camera` não é exposto.

### Medir a luz do ambiente

O `expo-camera` 58 não dá acesso aos quadros do preview no JavaScript (sem *frame
processor*, sem API de luminância ou exposição), então a luminância média de um quadro não
dá para calcular sem um módulo nativo novo. O que ele entrega é o EXIF de uma captura. Com
`onLightLevel`, o `CameraPreview` tira de tempos em tempos uma **captura de medição
silenciosa** (qualidade `0`, EXIF ligado, sem som nem animação) e estima a luz pelo que a
exposição automática escolheu:

- `EV100 = log2(N² / t) − log2(ISO / 100)` a partir de `ExposureTime` (t), `FNumber` (N) e
  `ISOSpeedRatings`, nas duas plataformas;
- na falta de um dos três: `EV100 = BrightnessValue + 5` (Bv APEX, que o iOS grava);
- `lux ≈ 2.5 · 2^EV100` (constante de fotômetro incidente `C = 250`).

```tsx
import { useState } from 'react';
import { View } from 'react-native';

import { CameraPreview, type CameraLightReading } from 'tempest-react-native-sdk/camera';
import { Alert } from 'tempest-react-native-sdk/ui';

export function LitCapture() {
  const [light, setLight] = useState<CameraLightReading | null>(null);

  return (
    <View style={{ flex: 1 }}>
      <CameraPreview
        style={{ flex: 1 }}
        onLightLevel={setLight}
        lightMeter={{ intervalMs: 3000, lowLightLux: 50 }}
      />
      {light?.isLow ? <Alert variant="warning" title="Está escuro: procure mais luz." /> : null}
    </View>
  );
}
```

`CameraLightReading`: `ev` (EV100), `lux` (aproximado), `isLow` (`lux < lowLightLux`) e
`source` (`'exposure'` ou `'brightness-value'`). `ref.measureLight()` faz uma leitura sob
demanda com as mesmas opções.

| `lightMeter` | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `intervalMs` | `number` | `3000` | Pausa entre o fim de uma leitura e a próxima captura. Mínimo `1000`. |
| `lowLightLux` | `number` | `50` (`DEFAULT_LOW_LIGHT_LUX`) | Limite do `isLow`. |
| `discardCapture` | `(uri: string) => void \| Promise<void>` | — | Apaga cada arquivo de medição. Erros são ignorados. |
| `onError` | `(error: CameraCaptureError) => void` | — | Leituras periódicas que falharam. `no-exposure-data` para o medidor. |

O medidor não trava o preview: a primeira leitura vem 750 ms depois do `onCameraReady`
(tempo para a exposição automática assentar), a próxima captura só é agendada depois que a
anterior termina (sem sobreposição), e ele para com `active={false}`, em segundo plano, ao
desmontar e enquanto `flash` não for `'off'` ou `enableTorch` estiver ligado.

!!! warning "Recalibre o limite"
    `50` lux (uma sala de estar à meia-luz) é ponto de partida. Esta escala não é a de uma
    luminância média de pixels: se o produto já tem uma regra (por exemplo o limite de
    brilho do app web), meça as mesmas cenas nos dois e escolha o `lowLightLux`
    equivalente em aparelhos Android e iOS físicos.

!!! danger "Custo e limitações"
    - **Cada leitura é uma foto de verdade.** No iOS o `expo-camera` sempre processa a
      imagem em tamanho cheio (ignora `skipProcessing`); em aparelho antigo isso pode levar
      um segundo ou mais e gasta bateria. Mantenha `intervalMs` em alguns segundos e
      desligue o medidor quando a tela não precisar (tire o `onLightLevel`).
    - **Arquivos no cache.** Cada leitura grava um JPEG no cache. Apague com
      `discardCapture`, por exemplo `(uri) => new File(uri).delete()` do
      `expo-file-system` (já vem com o `expo`); senão o sistema limpa o cache quando quiser.
    - **Obturador.** Usa `shutterSound: false`, mas alguns países obrigam o som (ex.:
      Japão) e ele pode tocar lá. A animação do obturador fica desligada enquanto houver
      `onLightLevel`, o que vale também para o `takePicture`.
    - **Flash e lanterna.** A prop `flash` vale para toda captura, então uma captura de
      medição o dispararia; e com a lanterna acesa a câmera expõe para a lâmpada. O medidor
      pausa nos dois casos e `measureLight` rejeita com `flash-active`. Meça com o flash
      desligado e ligue-o só quando o usuário for tirar a foto.
    - **Luz refletida.** A exposição automática supõe uma cena média: uma folha branca lê
      mais claro, uma mesa escura mais escuro. Em cena muito escura a câmera chega no
      obturador mais longo / ISO mais alto e a estimativa para de cair: o `isLow` continua
      certo, o lux exato não.
    - **Web:** a captura não traz EXIF de exposição; o medidor avisa `no-exposure-data` uma
      vez e para.

Para conferir uma foto **depois** de tirada, chame `takePicture({ exif: true })` e passe
`photo.exif` para `estimateSceneLight(exif, { lowLightLux })`, a função pura que o medidor
usa (também exportada).

### Validar a luz da foto

Para validar uma foto já tirada com a **mesma escala do SDK web** (média BT.709 de `0` a
`255`), combine `measurePhotoLuminance` (de `/imaging`) com `isLuminanceAcceptable` e
`LowLuminanceError` (de `/capture` ou `/vision`):

```tsx
import { isLuminanceAcceptable, LowLuminanceError } from 'tempest-react-native-sdk/capture';
import { measurePhotoLuminance } from 'tempest-react-native-sdk/imaging';
import type { CameraPreviewHandle } from 'tempest-react-native-sdk/camera';

export async function captureValidatedPhoto(camera: CameraPreviewHandle) {
  const photo = await camera.takePicture({ quality: 0.8 });
  const luminance = await measurePhotoLuminance(photo.uri);
  const threshold = 70; // apenas exemplo; defina o limite do seu produto

  if (!isLuminanceAcceptable(luminance, threshold)) {
    throw new LowLuminanceError(luminance, threshold);
  }
  return photo;
}
```

- `70` é **apenas um exemplo** — o SDK não define um limite padrão; escolha o valor para o
  seu caso de uso.
- Esta escala (`0`–`255`, luminância média dos pixels) é a mesma do SDK web
  (`computeImageLuminance`), enquanto `onLightLevel` estima **lux** a partir do EXIF e
  serve como aviso ao vivo antes do obturador.
- `measurePhotoLuminance` reduz a foto para PNG com maior lado `256` px usando
  `expo-image-manipulator` (o arquivo reduzido fica no cache do app até o sistema limpar),
  decodifica o PNG em JS puro e chama `computeImageLuminance`.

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
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma do status e da lanterna. Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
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

`capturePhoto` e `pickFromLibrary` rejeitam com o mesmo `CameraCaptureError` do preview;
decida pelo `code`, não pela mensagem (em inglês, para log):

| `code` | Quando |
| --- | --- |
| `unavailable` | `expo-image-picker` não carrega (ou, no mock, `available: false`). |
| `permission` | Permissão de câmera (ou da galeria, no `pickFromLibrary`) negada, mas ainda pode ser pedida. |
| `permission-blocked` | Permissão recusada de vez: ofereça `openSettings()`. |

```tsx
import { CameraCaptureError, createExpoImagePickerAdapter } from 'tempest-react-native-sdk/camera';

const adapter = createExpoImagePickerAdapter();

export async function takeAvatar(): Promise<string | null> {
  try {
    const media = await adapter.capturePhoto({ allowsEditing: true, aspect: [1, 1] });
    return media?.uri ?? null;
  } catch (error) {
    if (error instanceof CameraCaptureError && error.code === 'permission-blocked') {
      await adapter.openSettings();
      return null;
    }
    throw error;
  }
}
```

O `useCamera` captura o erro e coloca a mensagem em `camera.error`; ali, decida o que
mostrar pelo `camera.status` (`'blocked'` → ofereça `openSettings`).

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

## Pré-pedido de câmera e fotos

- `<CameraPreview permissionPrompt />` (com um `ModalsProvider`): o botão do portão abre
  o modal estilizado do SDK em vez do diálogo do sistema direto; "Agora não" mantém o
  portão.
- `createExpoImagePickerAdapter(undefined, { prompt: ask })`, com o `ask` do
  `usePermissionPrompt`: `requestPermission` e o pedido que uma captura ou escolha na
  galeria fazem passam pelo modal (`camera` e `mediaLibrary`).

Sem a opção, nada muda. Detalhes em [Pedir permissão com contexto](../tutorial/permission-prompt.md).

## Recapitulando

- `expo-camera` para `CameraPreview`, `BarcodeScanner` e `useMediaPermission`;
  `expo-image-picker` (já obrigatória) para fotos.
- `CameraPreview` cuida da permissão e pausa em segundo plano; `active={false}` libera a
  câmera.
- `ref.takePicture()` tira a foto pelo preview com o `flash`; falhas são
  `CameraCaptureError` com `code`.
- `onLightLevel` estima a luz pelo EXIF de capturas de medição silenciosas; recalibre o
  `lowLightLux` contra a regra do produto.
- `BarcodeScanner` devolve o resultado no formato do web e suprime repetições.
- `useMediaPermission` lê sem pedir; `'denied'` pede o caminho dos Ajustes.
- Fotos via `useCamera` + adapter; os adapters rejeitam com `CameraCaptureError`
  (`unavailable`, `permission`, `permission-blocked`); `createMockCameraAdapter` em teste e
  simulador.
- `/capture` normaliza leituras sem módulo nativo.
