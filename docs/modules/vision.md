# Vision (visão computacional no dispositivo)

Visão computacional **no próprio celular**: sem servidor de inferência e sem mandar a foto
para lugar nenhum. O subpath `tempest-react-native-sdk/vision` roda três tarefas clássicas
sobre modelos ONNX:

- **classificação** (`Classifier`): que imagem é essa?
- **detecção** (`Detector`): onde estão os objetos?
- **segmentação de instâncias** (`Segmenter`): qual é o contorno exato de cada objeto?

A API é a mesma do `tempest-react-sdk/vision` (web) e do `ort-vision-sdk` em Python: você
cria a tarefa com `await Tarefa.create(modelo, opções)`, chama `predict(imagem)` e recebe um
array de resultados, um por imagem. Aprendeu uma, sabe as três.

```tsx
import { Detector, type PixelData } from 'tempest-react-native-sdk/vision';

export async function detectObjects(frame: PixelData): Promise<void> {
  const det = await Detector.create('https://cdn.exemplo.com/models/yolo11n.onnx', { cache: true });
  const result = (await det.predict(frame))[0];

  for (const d of result) {
    console.log(d.name, d.conf.toFixed(2), d.box.xyxy);
  }
}
```

!!! info "Diferença do web"
    No web, `predict()` aceita URL, `Blob`, `<img>` ou `<video>`. No React Native, o Expo não
    expõe pixels decodificados, então **`predict()` recebe pixels** (`RGBImage` ou
    `{ data, width, height }`). Veja [A imagem de entrada](#a-imagem-de-entrada).

## Instalação

O motor que roda os modelos `.onnx` é o
[`onnxruntime-react-native`](https://onnxruntime.ai/docs/get-started/with-javascript/react-native.html),
uma **peer dependency opcional** (faixa aceita: `>=1.24.0`):

```bash
npx expo install onnxruntime-react-native
```

Depois, registre o plugin dele no `app.json` e gere um **development build**:

```json title="app.json"
{
  "expo": {
    "plugins": ["onnxruntime-react-native"]
  }
}
```

```bash
npx expo run:android   # ou: npx expo run:ios / eas build --profile development
```

!!! warning "Não roda no Expo Go"
    O Expo Go só traz os módulos nativos que vêm com ele, e o ONNX Runtime não é um deles.
    No Expo Go o subpath **continua importando e empacotando** (o runtime é carregado só no
    primeiro uso), as funções puras (`softmax`, `nms`, `letterbox`…) funcionam, mas criar uma
    tarefa rejeita com `ModelLoadError` (que também casa com
    `instanceof OrtRuntimeUnavailableError`).

### Saber antes se o runtime está lá

Duas funções deixam a tela decidir sem esperar um erro:

| Função | Retorno | Para quê |
| --- | --- | --- |
| `isOrtRuntimeAvailable()` | `boolean` | Esconder o recurso de inferência no Expo Go, de forma síncrona. |
| `loadOrtRuntime()` | `Promise<OrtRuntime>` | Falhar cedo numa tela que vai precisar de inferência. Rejeita com `OrtRuntimeUnavailableError`. |
| `ORT_PACKAGE` | `'onnxruntime-react-native'` | Nome do pacote, para mensagens. |

```tsx
import type { ReactNode } from 'react';
import { Text } from 'react-native';

import { isOrtRuntimeAvailable } from 'tempest-react-native-sdk/vision';

export function InferenceGate({ children }: { children: ReactNode }) {
  if (!isOrtRuntimeAvailable()) {
    return <Text>A detecção precisa de um development build.</Text>;
  }
  return <>{children}</>;
}
```

```tsx
import { loadOrtRuntime, OrtRuntimeUnavailableError } from 'tempest-react-native-sdk/vision';

export async function prepareInference(): Promise<boolean> {
  try {
    await loadOrtRuntime();
    return true;
  } catch (error) {
    if (error instanceof OrtRuntimeUnavailableError) {
      console.warn(error.message);
      return false;
    }
    throw error;
  }
}
```

!!! tip "Uma falha não fica em cache"
    Se o carregamento falhar, a próxima chamada tenta de novo. Instalar o binding e recarregar
    o bundle JS basta para recuperar.

### Spike experimental: ExecuTorch (`.pte`)

O runtime padrão de `/vision` continua sendo o **ONNX Runtime** (`onnxruntime-react-native`).
O `react-native-fast-tflite` (TFLite) está **descartado** no projeto.

Para o spike da issue #125, `/vision` também expõe um loader lazy **experimental** para
`react-native-executorch` (`>=1.0.0`, sem adicioná-lo como peer dependency ainda):

| Símbolo | Retorno / Valor |
| --- | --- |
| `EXECUTORCH_PACKAGE` | `'react-native-executorch'` |
| `EXECUTORCH_BLOB_UTIL_PACKAGE` | `'react-native-blob-util'` |
| `isExecuTorchRuntimeAvailable()` | `boolean` |
| `loadExecuTorchRuntime()` | `Promise<ExecuTorchRuntime>` (rejeita com `ExecuTorchRuntimeUnavailableError`) |

Exige **New Architecture**, `react-native-blob-util` (`>=0.24.11`) e **development build**
(não roda no Expo Go). A integração completa com `Classifier`, `Detector` e `Segmenter` e a
detecção prévia do módulo nativo sob Metro aguardam validação com um modelo `.pte` real em
Android e iOS.

## A imagem de entrada

Toda tarefa recebe um `ImageInput`:

```tsx
type ImageInput = RGBImage | PixelData;
```

| Tipo | Campos | Observação |
| --- | --- | --- |
| `PixelData` | `data`, `width`, `height`, `format?` | `data` é `Uint8Array`, `Uint8ClampedArray` ou `ArrayBuffer`, linha a linha, de cima para baixo. Estruturalmente compatível com o `ImageData` do DOM. |
| `PixelFormat` | `'rgb'`, `'rgba'`, `'bgr'`, `'bgra'` | Sem `format`, o SDK deduz pelo tamanho: 3 bytes por pixel é `rgb`, 4 é `rgba`. O alfa é descartado, não composto. |
| `RGBImage` | `data`, `width`, `height` | A forma canônica: HWC, 3 bytes por pixel. `new RGBImage(data, width, height)` valida o tamanho. |

```tsx
import { loadImage, RGBImage, type PixelData } from 'tempest-react-native-sdk/vision';

export async function toCanonical(rgba: Uint8Array, width: number, height: number) {
  const frame: PixelData = { data: rgba, width, height };
  const fromBgra: PixelData = { data: rgba, width, height, format: 'bgra' };
  const blank = new RGBImage(new Uint8Array(width * height * 3), width, height);

  const image = await loadImage(frame);
  console.log(image.width, image.height, fromBgra.format, blank.width);
}
```

`loadImage(input)` devolve a `RGBImage` canônica e lança `ImageLoadError` para buffer com
tamanho errado, dimensão não positiva ou para uma **string** (um URI não é aceito).

### Como conseguir os pixels no celular

- **Câmera em tempo real:** um frame processor (por exemplo o `frame.toArrayBuffer()` do
  `react-native-vision-camera` num formato RGB/RGBA) ou uma leitura de GL
  (`gl.readPixels` do `expo-gl`). Os dois entregam RGBA.
- **Foto parada:** reduza antes com o [`/imaging`](imaging.md) (`resizeImage`) e decodifique
  o PNG resultante com um decodificador em JS puro da sua escolha.
- **Pixels que já estão na memória:** vindos de um servidor ou de outro modelo.

!!! tip "Reduza antes de decodificar"
    As tarefas redimensionam para a entrada do modelo (224 ou 640 pixels) de qualquer jeito, e
    uma foto de 12 MP vira 48 MB de RGBA. Reduzir primeiro economiza memória e tempo.

!!! info "Diferença do web"
    O web decodifica URL, `Blob` e elementos do DOM com um canvas. O React Native não tem
    canvas, e o `expo-image-manipulator` só devolve um arquivo ou base64 JPEG/PNG.
    `computeImageLuminance` (reexportada de `/capture`) aceita pixels já decodificados e não
    reduz a imagem; para medir um URI de foto, use `measurePhotoLuminance` de
    [`/imaging`](imaging.md). `useCameraStream` e `useLiveLuminance` continuam não
    existindo no nativo: para câmera, use o [`/camera`](../tutorial/platform-apis.md) ou um
    frame processor.

## De onde vem o modelo

O primeiro argumento de todo `create()` é um `ModelSource`:

| Forma | O que acontece |
| --- | --- |
| URL `http://` ou `https://` | O SDK baixa os bytes (o runtime nativo não baixa nada) e carrega da memória. |
| Qualquer outra string | Caminho local ou URI `file://`, entregue ao runtime como está. |
| `ArrayBuffer` / `Uint8Array` | Os bytes do modelo. |

Para um modelo que vai **dentro do app**, use o `expo-asset` e passe o `localUri`:

```tsx
import { Asset } from 'expo-asset';

import { Detector } from 'tempest-react-native-sdk/vision';

export async function loadBundledModel(): Promise<Detector> {
  const [asset] = await Asset.loadAsync(require('./assets/models/yolo11n.onnx'));
  return Detector.create(asset.localUri ?? asset.uri, {
    metadata: { names: "{0: 'pessoa', 1: 'carro'}" },
  });
}
```

!!! warning "O Metro precisa conhecer a extensão `.onnx`"
    Adicione `onnx` (e `ort`, se usar) em `resolver.assetExts` do `metro.config.js`; sem isso,
    o `require('./model.onnx')` não resolve.

!!! warning "Modelo por caminho não tem metadados lidos"
    O SDK lê o mapa de metadados do modelo (`names`, `task`, `imgsz`) **dos bytes**. Quando o
    modelo vem de um caminho, os bytes não passam pelo SDK, e o mapa fica vazio: os rótulos
    caem para o preset COCO (se o modelo tiver 80 classes) ou para `class_0`, `class_1`…
    Passe `metadata` (como acima) ou `labels` para resolver. Um `Classifier` carregado assim
    com `normalization: 'auto'` cai em `'imagenet'` e avisa uma vez com `console.warn` em
    build de desenvolvimento.

### Opções da sessão

Todas as tarefas aceitam, além das próprias, as opções de `OrtSessionOptions`:

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `providers` | `readonly ProviderSpec[]` | `['cpu']` (`DEFAULT_PROVIDERS`) | Execution providers em ordem de preferência: `'cpu'`, `'xnnpack'`, `'coreml'` (iOS), `'nnapi'` (Android), ou o objeto `{ name, ...opções }`. |
| `cache` | `boolean \| string` | `false` | Guarda em memória os bytes de um modelo baixado por URL. `true` usa o balde `DEFAULT_MODEL_CACHE` (`'ort-vision-sdk-models'`); uma string nomeia o balde. Ignorado para caminho e bytes. |
| `sessionOptions` | `Record<string, unknown>` | — | Repassado ao `InferenceSession.create`. |
| `readMetadata` | `boolean` | `true` | Lê o mapa de metadados dos bytes. |
| `metadata` | `Record<string, string>` | — | Mapa de metadados informado por você; vence o lido dos bytes. Só existe no nativo. |
| `requestInit` | `RequestInit` | — | Opções do `fetch` quando o modelo é URL (por exemplo, um header de autorização). |

```tsx
import { Detector } from 'tempest-react-native-sdk/vision';

export async function createFastDetector(): Promise<Detector> {
  return Detector.create('https://cdn.exemplo.com/models/yolo11n.onnx', {
    providers: ['xnnpack', 'cpu'],
    cache: 'meus-modelos',
    requestInit: { headers: { Authorization: 'Bearer token' } },
  });
}
```

!!! info "Diferença do web"
    - **Providers:** os nomes são os nativos (`cpu`, `xnnpack`, `coreml`, `nnapi`), não
      `webgpu`/`wasm`, e não há sondagem de capacidade nem fallback automático. Um provider
      não suportado é rejeitado na criação da sessão e aparece como `ModelLoadError`.
    - **Cache:** fica **só em memória** e se perde quando o bundle JS recarrega (não existe
      Cache Storage). Para manter o modelo entre aberturas do app, empacote-o como asset.
    - **Meia precisão:** não há entrada `float16` (o Hermes não tem `Float16Array`). Exporte o
      modelo em `float32`.
    - Não existem `configureOrtAssets` nem `env.wasm.proxy`: não há `.wasm` para servir.

!!! tip "Modelos otimizados no Python"
    Um modelo passado pelo `optimize_model` do `ort-vision-sdk` em Python leva a chave de
    metadados `GRAPH_OPTIMIZATION_KEY` (`'ovs.graph_optimization'`). Quando ela existe e você
    não passou `graphOptimizationLevel`, a sessão desliga a otimização de grafo na abertura,
    que já foi feita offline. `QUANTIZATION_KEY` (`'ovs.quantization'`) marca um modelo
    quantizado.

## Detector: onde estão os objetos

`Detector` roda modelos YOLO anchor-free (v8, v9, v10, v11, v12, v26) e devolve uma caixa
por objeto.

```tsx
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { Detector, type PixelData } from 'tempest-react-native-sdk/vision';

export function DetectorScreen({ frame }: { frame: PixelData | null }) {
  const [detector, setDetector] = useState<Detector | null>(null);
  const [labels, setLabels] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    let created: Detector | null = null;
    void (async () => {
      created = await Detector.create('https://cdn.exemplo.com/models/yolo11n.onnx', {
        cache: true,
        confThreshold: 0.4,
      });
      await created.warmup();
      if (alive) setDetector(created);
      else await created.session.release();
    })();
    return () => {
      alive = false;
      void created?.session.release();
    };
  }, []);

  useEffect(() => {
    if (detector === null || frame === null) return;
    void detector.predict(frame).then(([result]) => {
      setLabels(result.detections.map((d) => `${d.name} ${(d.conf * 100).toFixed(0)}%`));
    });
  }, [detector, frame]);

  if (detector === null) return <Text>Carregando modelo…</Text>;
  return (
    <View>
      {labels.map((label) => (
        <Text key={label}>{label}</Text>
      ))}
    </View>
  );
}
```

!!! tip "Libere a sessão ao desmontar"
    A sessão nativa segura memória fora do JS. `task.session.release()` a libera; depois disso
    a tarefa fica inutilizável.

### A forma do resultado

`predict()` sempre devolve uma **Promise de um array de 1 elemento**, um envelope por
imagem, como o `YOLO("img.jpg")` do Ultralytics. Daí o `[0]` depois do `await`.

O envelope `DetectionResults` é **iterável** (`for...of` dá um `DetectionResult` por objeto)
e também tem `length`, `get(index)`, `detections`, `names` (id → nome), `origImg`,
`origShape` (`[altura, largura]`) e `speed`. Cada detecção traz os nomes do Ultralytics e os
equivalentes verbosos:

| Estilo Ultralytics | Nome verboso | Tipo | O que é |
| --- | --- | --- | --- |
| `d.cls` | `d.classId` | `number` | id da classe |
| `d.name` | `d.className` | `string` | nome resolvido da classe |
| `d.conf` | `d.confidence` | `number` | confiança em `[0, 1]` |
| `d.box` | `d.bbox` | `BoundingBox` | a caixa, em pixels da imagem original |
| — | `d.croppedImage` | `RGBImage` | o recorte da caixa, gerado só quando lido |

A `BoundingBox` expõe as coordenadas em vários formatos:

```tsx
import { Detector, type PixelData } from 'tempest-react-native-sdk/vision';

export async function readBoxes(det: Detector, frame: PixelData) {
  const result = (await det.predict(frame))[0];
  for (const d of result) {
    console.log(d.box.xyxy);
    console.log(d.box.xywh);
    console.log(d.box.asXywh());
    console.log(d.box.xyxyn(result.origShape));
    console.log(d.box.width, d.box.height, d.box.area);
  }

  const { xyxy, cls, conf } = result.boxes;
  console.log(result.boxes.length, xyxy, cls, conf, result.names);
}
```

| Membro | Retorno |
| --- | --- |
| `xyxy` | `[x1, y1, x2, y2]` em pixels absolutos |
| `xywh` | `[cx, cy, w, h]`, centro em `(cx, cy)` |
| `asXywh()` | `[x, y, w, h]`, canto superior esquerdo em `(x, y)` |
| `xyxyn(origShape)` / `xywhn(origShape)` | as mesmas, normalizadas em `[0, 1]` |
| `asIntXyxy()` | `xyxy` truncado para pixels inteiros |
| `width`, `height`, `area` | medidas (nunca negativas) |

!!! tip "Visão em massa: `result.boxes`"
    Para desenhar tudo de uma vez (num `react-native-svg`, por exemplo), use a coleção
    `Boxes`: `boxes.xyxy` (`Float32Array` de `4 * N`), `boxes.cls` (`Int32Array`),
    `boxes.conf` (`Float32Array`), mais `xywh`, `xyxyn`, `xywhn`, `data` e `length`.

### Opções do `Detector`

| Opção de `create()` | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `head` | `'yolo'` | `'yolo'` | Família do decodificador. Não é detectada do modelo. |
| `labels` | `LabelSpec` | nomes do modelo → COCO (80 classes) → `class_N` | Rótulos; veja [Rótulos](#rotulos). |
| `numClasses` | `number` | lido do shape de saída | Valida os rótulos contra o modelo. |
| `inputSize` | `readonly [number, number]` | `[640, 640]` | `[largura, altura]`; só vale quando o grafo deixa a resolução dinâmica. |
| `confThreshold` | `number` | `0.25` | Confiança mínima. |
| `iouThreshold` | `number` | `0.45` | IoU do non-maximum suppression. |
| `maxDetections` | `number` | `300` | Máximo de detecções por imagem. |
| `raiseOnEmpty` | `boolean` | `false` | Lança `NoDetectionsError` quando nada é encontrado. |

`predict(image, options)` aceita `confThreshold`, `iouThreshold`, `raiseOnEmpty` (sobrescrevem
os do `create()` nessa chamada) e `classes`, a lista de ids a manter:

```tsx
import { Detector, type PixelData } from 'tempest-react-native-sdk/vision';

export async function onlyPeopleAndCars(det: Detector, frame: PixelData) {
  const result = (
    await det.predict(frame, {
      confThreshold: 0.4,
      iouThreshold: 0.5,
      classes: [0, 2],
    })
  )[0];
  console.log(result.length);
}
```

`call(image, options)` é um alias de `predict()`. Os getters `head`, `labels`, `names`,
`inputSize` (a resolução que a inferência usa de fato) e `numClasses` descrevem a tarefa.

### `raiseOnEmpty`: quando "não achei nada" é erro

Por padrão, não encontrar nada é uma inferência bem-sucedida e devolve um envelope vazio.
Quando o vazio deve **parar** o fluxo (um cadastro que exige um documento na foto, por
exemplo), ligue `raiseOnEmpty` e trate o `NoDetectionsError`:

```tsx
import { Detector, NoDetectionsError, type PixelData } from 'tempest-react-native-sdk/vision';

export async function requireDocument(frame: PixelData) {
  const det = await Detector.create('https://cdn.exemplo.com/models/doc.onnx', {
    confThreshold: 0.7,
    raiseOnEmpty: true,
  });
  try {
    const result = (await det.predict(frame))[0];
    console.log(result.length);
  } catch (error) {
    if (error instanceof NoDetectionsError) {
      console.warn(error.message);
    }
  }
}
```

A mensagem nomeia o threshold aplicado e o filtro de classes, quando houver:
`No detections among classes [0, 2]: nothing cleared confThreshold=0.7.`

## Classifier: que imagem é essa

```tsx
import { Classifier, type PixelData } from 'tempest-react-native-sdk/vision';

export async function classify(frame: PixelData) {
  const clf = await Classifier.create('https://cdn.exemplo.com/models/yolo11n-cls.onnx');
  const r = (await clf.predict(frame, { topK: 5 }))[0];

  console.log(r.name, r.conf, r.cls);
  console.log(r.probs.top5, r.probs.top5conf);
  for (const p of r.probabilities) {
    console.log(p.name, p.conf);
  }
  console.log(clf.normalization, clf.appliesSoftmax, clf.inputSize);
}
```

O envelope `ClassificationResults` traz:

- `cls`, `conf`, `name`: a classe vencedora;
- `probs` (`Probs`): o vetor completo em `data`, mais `top1`, `top1conf`, `top5`,
  `top5conf`, `length`;
- `probabilities`: lista `{ classId, className, probability, cls, name, conf }` ordenada,
  cortada no `topK` quando você passa `predict(img, { topK })`;
- `result`, `names`, `origImg`, `origShape`, `speed`.

| Opção de `create()` | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `labels` | `LabelSpec` | nomes do modelo → `class_N` | Rótulos. |
| `numClasses` | `number` | lido do shape `(B, nc)` | Valida os rótulos. |
| `inputSize` | `readonly [number, number]` | `[224, 224]` | Só quando o grafo é dinâmico. |
| `normalization` | `'auto' \| 'imagenet' \| 'ultralytics' \| 'none'` | `'auto'` | Pré-processamento que o modelo espera. |
| `mean` / `std` | `readonly [number, number, number]` | do preset | Média e desvio por canal; com eles, a normalização vira `'custom'`. |
| `applySoftmax` | `boolean` | `false` para classificador Ultralytics, `true` para o resto | Se a saída ainda precisa de softmax. |

### O que o classificador assume do seu modelo

- **Normalização.** Com `'auto'`, o SDK lê os metadados do export: um classificador
  Ultralytics recebe `'ultralytics'` (pixels crus em `[0, 1]`); todo o resto recebe
  `'imagenet'` (`IMAGENET_MEAN` / `IMAGENET_STD`). `'none'` é a mesma identidade que
  `'ultralytics'`. Passar `normalization` junto com `mean`/`std`, ou um nome desconhecido,
  lança `RangeError`.
- **Softmax.** Um export Ultralytics já termina em softmax; aplicar outro mantém o ranking e
  achata as confianças. O padrão já evita isso; para outro modelo que já emite
  probabilidades, passe `applySoftmax: false`.

!!! warning "Normalização errada não lança erro"
    Um tensor preparado diferente do treino só piora as predições, em silêncio. Se o modelo
    acerta pouco, leia `clf.normalization` e `clf.appliesSoftmax` primeiro. Lembre que um
    modelo carregado **por caminho** não tem metadados lidos, então `'auto'` cai em
    `'imagenet'` (com um `console.warn` único em desenvolvimento); passe `metadata` ou
    `normalization` explicitamente.

```tsx
import { Classifier } from 'tempest-react-native-sdk/vision';

export async function createPetClassifier() {
  return Classifier.create('https://cdn.exemplo.com/models/resnet50.onnx', {
    labels: ['gato', 'cachorro', 'pássaro'],
    normalization: 'imagenet',
    inputSize: [224, 224],
    applySoftmax: true,
  });
}
```

## Segmenter: o contorno de cada objeto

`Segmenter` roda modelos YOLO de segmentação de instâncias (v8-seg, v11-seg, v26-seg), com
duas saídas: as predições por âncora e as máscaras-protótipo.

```tsx
import { Segmenter, type PixelData } from 'tempest-react-native-sdk/vision';

export async function segment(frame: PixelData) {
  const seg = await Segmenter.create('https://cdn.exemplo.com/models/yolo11n-seg.onnx', {
    maskThreshold: 0.5,
  });
  const result = (await seg.predict(frame, { classes: [0] }))[0];

  for (const s of result) {
    console.log(s.name, s.conf, s.box.xyxy);
    console.log(s.mask.width, s.mask.height);
    const cutout = s.segmentedImage;
    console.log(cutout.width, cutout.height);
  }
  console.log(result.masks.length, result.boxes.xyxy);
}
```

Cada `SegmentationResult` tem os mesmos campos de uma detecção, mais:

- `mask` (`Mask`): máscara binária recortada na caixa, com `data` em `0` (fundo) ou `255`
  (objeto), `width` e `height`;
- `segmentedImage` (`RGBImage`): o recorte da imagem com o fundo zerado, pronto para exibir.

O envelope `SegmentationResults` traz `boxes`, `masks` (coleção `Masks`), `detections`,
`names`, `origImg`, `origShape` e `speed`. As opções são as do `Detector` (com
`head: 'yolo-seg'`) mais `maskThreshold` (padrão `0.5`), o corte aplicado às máscaras suaves.

## `warmup()`: a primeira inferência não é representativa

Na primeira execução, o runtime aloca memória e escolhe kernels; num celular, o primeiro
frame pode travar enquanto todos os seguintes são rápidos. Chame `await task.warmup(runs)`
(padrão `1`) enquanto o indicador de carregamento ainda está na tela, como no exemplo do
`DetectorScreen`.

!!! tip "Rodadas em sequência"
    `session.run()` enfileira as chamadas: se um loop de câmera dispara mais rápido que o
    modelo responde, nunca há duas inferências da mesma sessão ao mesmo tempo. O buffer de
    entrada também é reaproveitado entre frames.

## Quanto tempo levou

Todo envelope traz `speed`, em milissegundos, como o `results[0].speed` do Ultralytics:

```tsx
import { Detector, type PixelData } from 'tempest-react-native-sdk/vision';

export async function measure(det: Detector, frame: PixelData) {
  const result = (await det.predict(frame))[0];
  const { load, preprocess, inference, postprocess } = result.speed;
  console.log(`load ${load.toFixed(1)} ms`, preprocess, inference, postprocess);
}
```

| Etapa | O que cobre |
| --- | --- |
| `load` | Validar os pixels e embrulhar numa `RGBImage`. Decodificar o arquivo acontece antes, fora do SDK. |
| `preprocess` | Letterbox/resize, normalização e montagem do tensor. |
| `inference` | A passada do ONNX Runtime. |
| `postprocess` | NMS, montagem das máscaras, top-k. |

Para perfis com memória e tamanho do modelo, veja o [`/perf`](perf.md).

## `OrtSession`: um modelo que nenhuma tarefa descreve

Cada tarefa tem uma `OrtSession` (acessível em `task.session`). Crie uma direto para rodar
um modelo qualquer, como um gerador de embeddings:

```tsx
import { OrtSession, softmax, topK } from 'tempest-react-native-sdk/vision';

export async function runRawModel() {
  const session = await OrtSession.create('https://cdn.exemplo.com/models/embedder.onnx');
  console.log(session.inputNames, session.inputShape, session.outputNames, session.providers);

  const input = session.tensor(new Float32Array(3 * 224 * 224), [1, 3, 224, 224]);
  const outputs = await session.run({ [session.inputName]: input });
  const first = outputs[session.outputNames[0]];
  const { indices, values } = topK(softmax(first.data as Float32Array), 3);
  console.log(indices, values);
  await session.release();
}
```

| Membro | Descrição |
| --- | --- |
| `OrtSession.create(model, options)` | Carrega o modelo (`OrtSessionOptions`). |
| `inputNames`, `inputName`, `outputNames` | Nomes do grafo; `inputName` é o primeiro. |
| `inputShapes`, `inputShape`, `outputShapes`, `outputShape` | Shapes declarados; eixos dinâmicos viram `null`. |
| `metadata` | Mapa de metadados (lido dos bytes + `options.metadata`). |
| `providers` | Providers com que a sessão foi criada. |
| `tensor(data, dims)` | Cria um tensor `float32` do runtime. |
| `run(feeds)` | Roda o modelo (enfileirado). Lança `InferenceError`. |
| `raw` | A `InferenceSession` do runtime, para o que o wrapper não cobre. |
| `release()` | Libera a sessão nativa. |

## Rótulos

`labels` aceita um `LabelSpec`:

| Forma | Exemplo | Resultado |
| --- | --- | --- |
| lista | `['gato', 'cachorro']` | índice = id da classe |
| dicionário | `{ 0: 'gato', 5: 'peixe' }` | lacunas viram `class_<id>` |
| preset | `'coco'` | as 80 classes do COCO (`COCO_CLASSES`) |
| `null` / `undefined` | — | `class_0` … `class_{n-1}`, exige `numClasses` |

Sem `labels`, a ordem é: nomes gravados no modelo (o `names` do Ultralytics) → COCO, se o
modelo tiver exatamente 80 classes → `class_N`. Um número de rótulos diferente do número de
classes do modelo lança `LabelMapError`. O SDK não lê rótulos de arquivo: leia você e passe
a lista.

## Erros

Todo erro de modelo, imagem ou inferência estende `OrtVisionError`, e todo `name` é uma
string literal (`error.name === 'ModelLoadError'` sobrevive à minificação do build de
release).

A falta do runtime segue o mesmo contrato do web e do [`/tabular`](tabular.md): carregar um
modelo sem ele rejeita com `ModelLoadError`, com a `OrtRuntimeUnavailableError` em `cause`.
O `instanceof OrtRuntimeUnavailableError` segue essa `cause`, então as duas checagens
funcionam. Só os carregadores de baixo nível (`loadOrtRuntime`, `toFloat32Tensor`,
`session.tensor`) lançam a `OrtRuntimeUnavailableError` direto.

| Erro | Quando |
| --- | --- |
| `OrtRuntimeUnavailableError` | `onnxruntime-react-native` não instalado ou ausente do binário (Expo Go). Lançada por `loadOrtRuntime`; nas tarefas, vem como `cause` de um `ModelLoadError`. |
| `ModelLoadError` | Download do modelo falhou, o runtime rejeitou o modelo ou um provider, o `head` não é suportado, ou o runtime falta. |
| `InferenceError` | O runtime falhou ao executar; o grafo não tem entradas ou saídas; a saída não veio no resultado; o classificador não produziu probabilidades; a saída não tem o formato que `decodeYolo`, `decodeYoloAnchors` ou `decodeYoloSeg` esperam. |
| `ImageLoadError` | Pixels inválidos, tamanho errado, URI no lugar de pixels, `Mask` com tamanho errado; nos helpers de pré-processamento, alvo de `resize` não positivo ou buffer de `toCHW`/`fromCv2` com tamanho errado. |
| `RangeError` | Não é um `OrtVisionError`: opções do classificador contraditórias (`normalization` com `mean`/`std`) ou preset de normalização desconhecido, como no web. É erro de programação, não de visão. |
| `LabelMapError` | Preset desconhecido ou número de rótulos diferente do modelo. |
| `NoDetectionsError` | Nada encontrado com `raiseOnEmpty: true`. |
| `ProviderNotAvailableError` | Mantido por paridade com o web; no nativo, provider inválido vira `ModelLoadError`. |

```tsx
import {
  Detector,
  ImageLoadError,
  InferenceError,
  LabelMapError,
  ModelLoadError,
  OrtRuntimeUnavailableError,
  OrtVisionError,
  type PixelData,
} from 'tempest-react-native-sdk/vision';

export async function safeDetect(frame: PixelData) {
  try {
    const det = await Detector.create('https://cdn.exemplo.com/models/yolo11n.onnx');
    await det.predict(frame);
  } catch (error) {
    if (error instanceof OrtRuntimeUnavailableError) {
      console.warn('Sem runtime: use um development build.');
    } else if (error instanceof ModelLoadError) {
      console.warn('Modelo não carregou:', error.message);
    } else if (error instanceof ImageLoadError) {
      console.warn('Pixels inválidos:', error.message);
    } else if (error instanceof LabelMapError) {
      console.warn('Rótulos não batem com o modelo:', error.message);
    } else if (error instanceof InferenceError) {
      console.warn('A inferência falhou:', error.message);
    } else if (error instanceof OrtVisionError) {
      console.warn('Outro erro de visão:', error.name);
    } else {
      throw error;
    }
  }
}
```

!!! tip "Teste `OrtRuntimeUnavailableError` antes de `ModelLoadError`"
    Um runtime ausente casa com as duas classes. Na ordem acima, o ramo do runtime vem
    primeiro; invertido, ele nunca seria alcançado.

## Referência: o que mais o subpath exporta

Os blocos que as tarefas usam por dentro também são públicos, para pipelines próprios:

| Grupo | Símbolos |
| --- | --- |
| Pré-processamento | `letterbox`, `letterboxToTensorData`, `resize`, `resizeToTensorData`, `normalize`, `toFloat32`, `toCHW`, `toTensor`, `toFloat32Tensor`, `writePlanarFloat32`, `zeroTensorData`, `fromCv2`, `toCv2` |
| Pós-processamento | `nms`, `batchedNms`, `decodeYolo`, `decodeYoloAnchors`, `decodeYoloSeg`, `softmax`, `topK`, `requireDetections` |
| Grafo e metadados | `declaredShapesFrom`, `spatialInputSize`, `resolveInputSize`, `detectionNumClasses`, `segmentationNumClasses`, `classificationNumClasses`, `readModelMetadata`, `modelNames`, `parseNames`, `decodeUtf8` |
| Normalização | `resolveNormalization`, `isUltralyticsClassifier`, `IMAGENET_MEAN`, `IMAGENET_STD`, `IDENTITY_MEAN`, `IDENTITY_STD`, `CUSTOM_NORMALIZATION` |
| Rótulos | `resolveLabels`, `defaultLabels`, `COCO_CLASSES` |
| Tipos e utilitários | `RGBImage`, `Mask`, `BoundingBox`, `Boxes`, `Probs`, `Masks`, `SpeedTimer`, `TensorBufferPool`, `VisionTask`, `asFloat32Array`, `DEFAULT_TENSOR_TYPE` |
| Luminância | `LUMINANCE_SAMPLE_MAX_EDGE`, `computeImageLuminance`, `isLuminanceAcceptable`, `LowLuminanceError`, `LuminanceSource` |
| Runtime | `loadOrtRuntime`, `isOrtRuntimeAvailable`, `ORT_PACKAGE`, `OrtSession`, `DEFAULT_PROVIDERS`, `DEFAULT_MODEL_CACHE`, `GRAPH_OPTIMIZATION_KEY`, `QUANTIZATION_KEY` e os tipos `Ort*` |

!!! info "Diferença do web: o que não foi portado"
    - `DetectClassify` (pipeline detectar → classificar num modelo só) e o `FusionError`.
    - `useCameraStream` e `useLiveLuminance`.
    - Entrada em meia precisão (`float16`) e a configuração de assets WASM.

## Recapitulando

- Instale `onnxruntime-react-native`, registre o plugin e use um **development build**;
  `isOrtRuntimeAvailable()` diz se o runtime está no binário.
- `Classifier`, `Detector` e `Segmenter` seguem o mesmo ciclo: `create()` → `warmup()` →
  `predict(pixels)` → `[0]` → `session.release()`.
- `predict()` recebe **pixels** (`PixelData` ou `RGBImage`), nunca um URI.
- O modelo vem de URL (baixado, com cache só em memória), caminho local (passe `metadata`
  ou `labels`) ou bytes.
- Erros de visão estendem `OrtVisionError`; a falta do runtime é um `ModelLoadError` que
  também casa com `instanceof OrtRuntimeUnavailableError`.
