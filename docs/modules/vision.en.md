# Vision (on-device computer vision)

Computer vision **on the phone itself**: no inference server, and the photo never leaves the
device. The `tempest-react-native-sdk/vision` subpath runs three classic tasks on ONNX
models:

- **classification** (`Classifier`): what is this image?
- **detection** (`Detector`): where are the objects?
- **instance segmentation** (`Segmenter`): what is the exact outline of each object?

The API is the same as `tempest-react-sdk/vision` (web) and the Python `ort-vision-sdk`: you
create the task with `await Task.create(model, options)`, call `predict(image)` and get back
an array of results, one per image. Learn one, know all three.

```tsx
import { Detector, type PixelData } from 'tempest-react-native-sdk/vision';

export async function detectObjects(frame: PixelData): Promise<void> {
  const det = await Detector.create('https://cdn.example.com/models/yolo11n.onnx', { cache: true });
  const result = (await det.predict(frame))[0];

  for (const d of result) {
    console.log(d.name, d.conf.toFixed(2), d.box.xyxy);
  }
}
```

!!! info "Difference from the web"
    On the web, `predict()` takes a URL, a `Blob`, an `<img>` or a `<video>`. On React Native,
    Expo does not expose decoded pixels, so **`predict()` takes pixels** (`RGBImage` or
    `{ data, width, height }`). See [The input image](#the-input-image).

## Installation

The engine that runs `.onnx` models is
[`onnxruntime-react-native`](https://onnxruntime.ai/docs/get-started/with-javascript/react-native.html),
an **optional peer dependency** (accepted range: `>=1.24.0`):

```bash
npx expo install onnxruntime-react-native
```

Then register its plugin in `app.json` and make a **development build**:

```json title="app.json"
{
  "expo": {
    "plugins": ["onnxruntime-react-native"]
  }
}
```

```bash
npx expo run:android   # or: npx expo run:ios / eas build --profile development
```

!!! warning "It does not run in Expo Go"
    Expo Go only ships the native modules bundled with it, and ONNX Runtime is not one of
    them. In Expo Go the subpath **still imports and bundles** (the runtime is loaded on first
    use), the pure functions (`softmax`, `nms`, `letterbox`…) work, but creating a task
    rejects with `ModelLoadError` (which also matches `instanceof OrtRuntimeUnavailableError`).

### Knowing up front whether the runtime is there

Two functions let a screen decide without waiting for an error:

| Function | Returns | What for |
| --- | --- | --- |
| `isOrtRuntimeAvailable()` | `boolean` | Hide the inference feature in Expo Go, synchronously. |
| `loadOrtRuntime()` | `Promise<OrtRuntime>` | Fail fast on a screen that is about to need inference. Rejects with `OrtRuntimeUnavailableError`. |
| `ORT_PACKAGE` | `'onnxruntime-react-native'` | The package name, for messages. |

```tsx
import type { ReactNode } from 'react';
import { Text } from 'react-native';

import { isOrtRuntimeAvailable } from 'tempest-react-native-sdk/vision';

export function InferenceGate({ children }: { children: ReactNode }) {
  if (!isOrtRuntimeAvailable()) {
    return <Text>Detection needs a development build.</Text>;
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

!!! tip "A failure is not cached"
    If loading fails, the next call tries again. Installing the binding and reloading the JS
    bundle is enough to recover.

### Experimental spike: ExecuTorch (`.pte`)

The default `/vision` runtime remains **ONNX Runtime** (`onnxruntime-react-native`).
`react-native-fast-tflite` (TFLite) is **rejected** for this project.

For the issue #125 spike, `/vision` also exposes an **experimental** lazy loader for
`react-native-executorch` (`>=1.0.0`, without declaring it as a peer dependency yet):

| Symbol | Return / Value |
| --- | --- |
| `EXECUTORCH_PACKAGE` | `'react-native-executorch'` |
| `EXECUTORCH_BLOB_UTIL_PACKAGE` | `'react-native-blob-util'` |
| `isExecuTorchRuntimeAvailable()` | `boolean` |
| `loadExecuTorchRuntime()` | `Promise<ExecuTorchRuntime>` (rejects with `ExecuTorchRuntimeUnavailableError`) |

Requires the **New Architecture**, `react-native-blob-util` (`>=0.24.11`), and a
**development build** (Expo Go is not supported). Full integration with `Classifier`,
`Detector`, and `Segmenter` plus Metro native-binding pre-checks wait for real `.pte`
validation on Android and iOS.

## The input image

Every task takes an `ImageInput`:

```tsx
type ImageInput = RGBImage | PixelData;
```

| Type | Fields | Note |
| --- | --- | --- |
| `PixelData` | `data`, `width`, `height`, `format?` | `data` is a `Uint8Array`, `Uint8ClampedArray` or `ArrayBuffer`, row by row, top to bottom. Structurally compatible with the DOM `ImageData`. |
| `PixelFormat` | `'rgb'`, `'rgba'`, `'bgr'`, `'bgra'` | Without `format`, the SDK infers it from the length: 3 bytes per pixel is `rgb`, 4 is `rgba`. Alpha is dropped, not composited. |
| `RGBImage` | `data`, `width`, `height` | The canonical form: HWC, 3 bytes per pixel. `new RGBImage(data, width, height)` validates the length. |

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

`loadImage(input)` returns the canonical `RGBImage` and throws `ImageLoadError` for a buffer
of the wrong length, a non-positive size, or a **string** (a URI is not accepted).

### Getting pixels on a phone

- **Live camera:** a frame processor (for example `react-native-vision-camera`'s
  `frame.toArrayBuffer()` on an RGB/RGBA pixel format) or a GL readback (`expo-gl`'s
  `gl.readPixels`). Both deliver RGBA.
- **Still photo:** shrink it first with [`/imaging`](imaging.md) (`resizeImage`) and decode the
  resulting PNG with a pure-JS decoder of your choice.
- **Pixels already in memory:** from a server or another model.

!!! tip "Shrink before decoding"
    The tasks resize to the model input (224 or 640 pixels) anyway, and a 12 MP photo is
    48 MB of RGBA. Shrinking first saves memory and time.

!!! info "Difference from the web"
    The web decodes URLs, `Blob`s and DOM elements through a canvas. React Native has no
    canvas, and `expo-image-manipulator` only returns a file or JPEG/PNG base64.
    `computeImageLuminance` (re-exported from `/capture`) accepts already-decoded pixels
    and does not downscale; to measure a photo URI, use `measurePhotoLuminance` from
    [`/imaging`](imaging.md). `useCameraStream` and `useLiveLuminance` are still not
    available on native: for the camera, use [`/camera`](../tutorial/platform-apis.md) or a
    frame processor.

## Where the model comes from

The first argument of every `create()` is a `ModelSource`:

| Form | What happens |
| --- | --- |
| `http://` or `https://` URL | The SDK downloads the bytes (the native runtime downloads nothing) and loads them from memory. |
| Any other string | A local path or `file://` URI, handed to the runtime as is. |
| `ArrayBuffer` / `Uint8Array` | The model bytes. |

For a model shipped **inside the app**, use `expo-asset` and pass its `localUri`:

```tsx
import { Asset } from 'expo-asset';

import { Detector } from 'tempest-react-native-sdk/vision';

export async function loadBundledModel(): Promise<Detector> {
  const [asset] = await Asset.loadAsync(require('./assets/models/yolo11n.onnx'));
  return Detector.create(asset.localUri ?? asset.uri, {
    metadata: { names: "{0: 'person', 1: 'car'}" },
  });
}
```

!!! warning "Metro has to know the `.onnx` extension"
    Add `onnx` (and `ort`, if you use it) to `resolver.assetExts` in `metro.config.js`;
    without it, `require('./model.onnx')` does not resolve.

!!! warning "A model loaded by path has no metadata read"
    The SDK reads the model's metadata map (`names`, `task`, `imgsz`) **from its bytes**. When
    the model comes from a path, the bytes never pass through the SDK and the map is empty:
    labels fall back to the COCO preset (if the model has 80 classes) or to `class_0`,
    `class_1`… Pass `metadata` (as above) or `labels` to fix it. A `Classifier` loaded that
    way with `normalization: 'auto'` falls back to `'imagenet'` and says so once with
    `console.warn` in development builds.

### Session options

Every task accepts, on top of its own, the `OrtSessionOptions`:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `providers` | `readonly ProviderSpec[]` | `['cpu']` (`DEFAULT_PROVIDERS`) | Execution providers in preference order: `'cpu'`, `'xnnpack'`, `'coreml'` (iOS), `'nnapi'` (Android), or the object `{ name, ...options }`. |
| `cache` | `boolean \| string` | `false` | Keep a URL model's bytes in memory. `true` uses the `DEFAULT_MODEL_CACHE` bucket (`'ort-vision-sdk-models'`); a string names the bucket. Ignored for paths and bytes. |
| `sessionOptions` | `Record<string, unknown>` | — | Forwarded to `InferenceSession.create`. |
| `readMetadata` | `boolean` | `true` | Read the metadata map from the bytes. |
| `metadata` | `Record<string, string>` | — | A metadata map you supply; wins over the one read from the bytes. Native only. |
| `requestInit` | `RequestInit` | — | `fetch` options when the model is a URL (for example an authorization header). |

```tsx
import { Detector } from 'tempest-react-native-sdk/vision';

export async function createFastDetector(): Promise<Detector> {
  return Detector.create('https://cdn.example.com/models/yolo11n.onnx', {
    providers: ['xnnpack', 'cpu'],
    cache: 'my-models',
    requestInit: { headers: { Authorization: 'Bearer token' } },
  });
}
```

!!! info "Difference from the web"
    - **Providers:** the names are the native ones (`cpu`, `xnnpack`, `coreml`, `nnapi`), not
      `webgpu`/`wasm`, and there is no capability probe or automatic fallback. An unsupported
      provider is rejected when the session is created and surfaces as `ModelLoadError`.
    - **Cache:** **in memory only**, lost when the JS bundle reloads (there is no Cache
      Storage). To keep a model across launches, ship it as an asset.
    - **Half precision:** there is no `float16` input (Hermes has no `Float16Array`). Export
      the model in `float32`.
    - There is no `configureOrtAssets` and no `env.wasm.proxy`: there are no `.wasm` files to
      serve.

!!! tip "Models optimized in Python"
    A model run through `optimize_model` of the Python `ort-vision-sdk` carries the
    `GRAPH_OPTIMIZATION_KEY` metadata key (`'ovs.graph_optimization'`). When it is present and
    you did not pass `graphOptimizationLevel`, the session turns graph optimization off at
    load time, since it was already done offline. `QUANTIZATION_KEY` (`'ovs.quantization'`)
    marks a quantized model.

## Detector: where are the objects

`Detector` runs anchor-free YOLO models (v8, v9, v10, v11, v12, v26) and returns one box per
object.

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
      created = await Detector.create('https://cdn.example.com/models/yolo11n.onnx', {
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

  if (detector === null) return <Text>Loading model…</Text>;
  return (
    <View>
      {labels.map((label) => (
        <Text key={label}>{label}</Text>
      ))}
    </View>
  );
}
```

!!! tip "Release the session on unmount"
    The native session holds memory outside JS. `task.session.release()` frees it; the task
    is unusable afterwards.

### The shape of the result

`predict()` always returns a **Promise of a 1-element array**, one envelope per image, like
Ultralytics' `YOLO("img.jpg")`. Hence the `[0]` after the `await`.

The `DetectionResults` envelope is **iterable** (`for...of` yields one `DetectionResult` per
object) and also has `length`, `get(index)`, `detections`, `names` (id → name), `origImg`,
`origShape` (`[height, width]`) and `speed`. Each detection carries both the Ultralytics
names and their verbose equivalents:

| Ultralytics style | Verbose name | Type | What it is |
| --- | --- | --- | --- |
| `d.cls` | `d.classId` | `number` | class id |
| `d.name` | `d.className` | `string` | resolved class name |
| `d.conf` | `d.confidence` | `number` | confidence in `[0, 1]` |
| `d.box` | `d.bbox` | `BoundingBox` | the box, in original-image pixels |
| — | `d.croppedImage` | `RGBImage` | the box crop, built only when read |

`BoundingBox` exposes the coordinates in several formats:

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

| Member | Returns |
| --- | --- |
| `xyxy` | `[x1, y1, x2, y2]` in absolute pixels |
| `xywh` | `[cx, cy, w, h]`, centered on `(cx, cy)` |
| `asXywh()` | `[x, y, w, h]`, top-left corner at `(x, y)` |
| `xyxyn(origShape)` / `xywhn(origShape)` | the same, normalized to `[0, 1]` |
| `asIntXyxy()` | `xyxy` truncated to whole pixels |
| `width`, `height`, `area` | measurements (never negative) |

!!! tip "Bulk view: `result.boxes`"
    To draw everything in one pass (in `react-native-svg`, for example), use the `Boxes`
    collection: `boxes.xyxy` (`Float32Array` of `4 * N`), `boxes.cls` (`Int32Array`),
    `boxes.conf` (`Float32Array`), plus `xywh`, `xyxyn`, `xywhn`, `data` and `length`.

### `Detector` options

| `create()` option | Type | Default | Description |
| --- | --- | --- | --- |
| `head` | `'yolo'` | `'yolo'` | Decoder family. Not detected from the model. |
| `labels` | `LabelSpec` | model names → COCO (80 classes) → `class_N` | Labels; see [Labels](#labels). |
| `numClasses` | `number` | read from the output shape | Validates the labels against the model. |
| `inputSize` | `readonly [number, number]` | `[640, 640]` | `[width, height]`; only used when the graph leaves the resolution dynamic. |
| `confThreshold` | `number` | `0.25` | Minimum confidence. |
| `iouThreshold` | `number` | `0.45` | Non-maximum suppression IoU. |
| `maxDetections` | `number` | `300` | Maximum detections per image. |
| `raiseOnEmpty` | `boolean` | `false` | Throw `NoDetectionsError` when nothing is found. |

`predict(image, options)` accepts `confThreshold`, `iouThreshold`, `raiseOnEmpty` (they
override the `create()` ones for that call) and `classes`, the ids to keep:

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

`call(image, options)` is an alias of `predict()`. The `head`, `labels`, `names`,
`inputSize` (the resolution inference really runs at) and `numClasses` getters describe the
task.

### `raiseOnEmpty`: when "found nothing" is an error

By default, finding nothing is a successful inference and returns an empty envelope. When
empty should **stop** the surrounding flow (a sign-up that needs a document in the photo, for
example), turn on `raiseOnEmpty` and handle `NoDetectionsError`:

```tsx
import { Detector, NoDetectionsError, type PixelData } from 'tempest-react-native-sdk/vision';

export async function requireDocument(frame: PixelData) {
  const det = await Detector.create('https://cdn.example.com/models/doc.onnx', {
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

The message names the threshold applied and the class filter, when there is one:
`No detections among classes [0, 2]: nothing cleared confThreshold=0.7.`

## Classifier: what is this image

```tsx
import { Classifier, type PixelData } from 'tempest-react-native-sdk/vision';

export async function classify(frame: PixelData) {
  const clf = await Classifier.create('https://cdn.example.com/models/yolo11n-cls.onnx');
  const r = (await clf.predict(frame, { topK: 5 }))[0];

  console.log(r.name, r.conf, r.cls);
  console.log(r.probs.top5, r.probs.top5conf);
  for (const p of r.probabilities) {
    console.log(p.name, p.conf);
  }
  console.log(clf.normalization, clf.appliesSoftmax, clf.inputSize);
}
```

The `ClassificationResults` envelope carries:

- `cls`, `conf`, `name`: the winning class;
- `probs` (`Probs`): the full vector in `data`, plus `top1`, `top1conf`, `top5`, `top5conf`,
  `length`;
- `probabilities`: a sorted `{ classId, className, probability, cls, name, conf }` list,
  cut at `topK` when you pass `predict(img, { topK })`;
- `result`, `names`, `origImg`, `origShape`, `speed`.

| `create()` option | Type | Default | Description |
| --- | --- | --- | --- |
| `labels` | `LabelSpec` | model names → `class_N` | Labels. |
| `numClasses` | `number` | read from the `(B, nc)` shape | Validates the labels. |
| `inputSize` | `readonly [number, number]` | `[224, 224]` | Only when the graph is dynamic. |
| `normalization` | `'auto' \| 'imagenet' \| 'ultralytics' \| 'none'` | `'auto'` | The preprocessing the model expects. |
| `mean` / `std` | `readonly [number, number, number]` | the preset's | Per-channel mean and deviation; with them, normalization becomes `'custom'`. |
| `applySoftmax` | `boolean` | `false` for an Ultralytics classifier, `true` otherwise | Whether the output still needs a softmax. |

### What the classifier assumes about your model

- **Normalization.** With `'auto'`, the SDK reads the export metadata: an Ultralytics
  classifier gets `'ultralytics'` (raw pixels in `[0, 1]`); everything else gets
  `'imagenet'` (`IMAGENET_MEAN` / `IMAGENET_STD`). `'none'` is the same identity as
  `'ultralytics'`. Passing `normalization` together with `mean`/`std`, or an unknown name,
  throws `RangeError`.
- **Softmax.** An Ultralytics export already ends in a softmax; applying another keeps the
  ranking and flattens the confidences. The default already avoids that; for any other model
  that already emits probabilities, pass `applySoftmax: false`.

!!! warning "Wrong normalization does not throw"
    A tensor prepared differently from training only makes predictions worse, silently. If
    the model is rarely right, read `clf.normalization` and `clf.appliesSoftmax` first.
    Remember that a model loaded **by path** has no metadata read, so `'auto'` falls back to
    `'imagenet'` (with a one-time `console.warn` in development); pass `metadata` or
    `normalization` explicitly.

```tsx
import { Classifier } from 'tempest-react-native-sdk/vision';

export async function createPetClassifier() {
  return Classifier.create('https://cdn.example.com/models/resnet50.onnx', {
    labels: ['cat', 'dog', 'bird'],
    normalization: 'imagenet',
    inputSize: [224, 224],
    applySoftmax: true,
  });
}
```

## Segmenter: the outline of each object

`Segmenter` runs YOLO instance-segmentation models (v8-seg, v11-seg, v26-seg), which have two
outputs: per-anchor predictions and prototype masks.

```tsx
import { Segmenter, type PixelData } from 'tempest-react-native-sdk/vision';

export async function segment(frame: PixelData) {
  const seg = await Segmenter.create('https://cdn.example.com/models/yolo11n-seg.onnx', {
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

Each `SegmentationResult` has the same fields as a detection, plus:

- `mask` (`Mask`): a binary mask cropped to the box, with `data` at `0` (background) or `255`
  (object), `width` and `height`;
- `segmentedImage` (`RGBImage`): the image crop with the background zeroed, ready to show.

The `SegmentationResults` envelope carries `boxes`, `masks` (a `Masks` collection),
`detections`, `names`, `origImg`, `origShape` and `speed`. The options are the `Detector`
ones (with `head: 'yolo-seg'`) plus `maskThreshold` (default `0.5`), the cutoff applied to
soft masks.

## `warmup()`: the first inference is not representative

On the first run the runtime allocates memory and picks kernels; on a phone the first frame
can stall while every later one is fast. Call `await task.warmup(runs)` (default `1`) while
the loading indicator is still on screen, as in the `DetectorScreen` example.

!!! tip "Runs are serialized"
    `session.run()` queues calls: if a camera loop fires faster than the model answers, there
    are never two inferences of the same session in flight. The input buffer is also reused
    across frames.

## How long it took

Every envelope carries `speed`, in milliseconds, like Ultralytics' `results[0].speed`:

```tsx
import { Detector, type PixelData } from 'tempest-react-native-sdk/vision';

export async function measure(det: Detector, frame: PixelData) {
  const result = (await det.predict(frame))[0];
  const { load, preprocess, inference, postprocess } = result.speed;
  console.log(`load ${load.toFixed(1)} ms`, preprocess, inference, postprocess);
}
```

| Stage | What it covers |
| --- | --- |
| `load` | Validating the pixels and wrapping them in an `RGBImage`. Decoding the file happens earlier, outside the SDK. |
| `preprocess` | Letterbox/resize, normalization and tensor packing. |
| `inference` | The ONNX Runtime forward pass. |
| `postprocess` | NMS, mask assembly, top-k. |

For profiles with memory and model size, see [`/perf`](perf.md).

## `OrtSession`: a model no task describes

Every task owns an `OrtSession` (available as `task.session`). Create one directly to run any
model, such as an embedding generator:

```tsx
import { OrtSession, softmax, topK } from 'tempest-react-native-sdk/vision';

export async function runRawModel() {
  const session = await OrtSession.create('https://cdn.example.com/models/embedder.onnx');
  console.log(session.inputNames, session.inputShape, session.outputNames, session.providers);

  const input = session.tensor(new Float32Array(3 * 224 * 224), [1, 3, 224, 224]);
  const outputs = await session.run({ [session.inputName]: input });
  const first = outputs[session.outputNames[0]];
  const { indices, values } = topK(softmax(first.data as Float32Array), 3);
  console.log(indices, values);
  await session.release();
}
```

| Member | Description |
| --- | --- |
| `OrtSession.create(model, options)` | Loads the model (`OrtSessionOptions`). |
| `inputNames`, `inputName`, `outputNames` | Graph names; `inputName` is the first one. |
| `inputShapes`, `inputShape`, `outputShapes`, `outputShape` | Declared shapes; dynamic axes are `null`. |
| `metadata` | The metadata map (read from the bytes + `options.metadata`). |
| `providers` | The providers the session was created with. |
| `tensor(data, dims)` | Builds a runtime `float32` tensor. |
| `run(feeds)` | Runs the model (queued). Throws `InferenceError`. |
| `raw` | The runtime `InferenceSession`, for whatever the wrapper does not cover. |
| `release()` | Frees the native session. |

## Labels

`labels` accepts a `LabelSpec`:

| Form | Example | Result |
| --- | --- | --- |
| list | `['cat', 'dog']` | index = class id |
| dictionary | `{ 0: 'cat', 5: 'fish' }` | gaps become `class_<id>` |
| preset | `'coco'` | the 80 COCO classes (`COCO_CLASSES`) |
| `null` / `undefined` | — | `class_0` … `class_{n-1}`, needs `numClasses` |

Without `labels`, the order is: names baked into the model (Ultralytics' `names`) → COCO, if
the model has exactly 80 classes → `class_N`. A label count different from the model's class
count throws `LabelMapError`. The SDK does not read labels from a file: read it yourself and
pass the list.

## Errors

Every model, image or inference error extends `OrtVisionError`, and every `name` is a
literal string (`error.name === 'ModelLoadError'` survives the minifier of a release build).

A missing runtime follows the same contract as the web and [`/tabular`](tabular.md):
loading a model without it rejects with `ModelLoadError`, with the
`OrtRuntimeUnavailableError` as `cause`. `instanceof OrtRuntimeUnavailableError` follows
that `cause`, so both checks work. Only the low-level loaders (`loadOrtRuntime`,
`toFloat32Tensor`, `session.tensor`) throw `OrtRuntimeUnavailableError` directly.

| Error | When |
| --- | --- |
| `OrtRuntimeUnavailableError` | `onnxruntime-react-native` not installed or missing from the binary (Expo Go). Thrown by `loadOrtRuntime`; from the tasks it arrives as the `cause` of a `ModelLoadError`. |
| `ModelLoadError` | The model download failed, the runtime rejected the model or a provider, the `head` is not supported, or the runtime is missing. |
| `InferenceError` | The runtime failed while running; the graph has no inputs or outputs; the output is missing from the result; the classifier produced no probabilities; the output does not have the shape `decodeYolo`, `decodeYoloAnchors` or `decodeYoloSeg` expect. |
| `ImageLoadError` | Invalid pixels, wrong length, a URI instead of pixels, a `Mask` of the wrong length; in the preprocess helpers, a non-positive `resize` target or a `toCHW`/`fromCv2` buffer of the wrong length. |
| `RangeError` | Not an `OrtVisionError`: contradictory classifier options (`normalization` with `mean`/`std`) or an unknown normalization preset, as on the web. A programming error, not a vision failure. |
| `LabelMapError` | Unknown preset, or a label count different from the model's. |
| `NoDetectionsError` | Nothing found with `raiseOnEmpty: true`. |
| `ProviderNotAvailableError` | Kept for parity with the web; on native an invalid provider becomes `ModelLoadError`. |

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
    const det = await Detector.create('https://cdn.example.com/models/yolo11n.onnx');
    await det.predict(frame);
  } catch (error) {
    if (error instanceof OrtRuntimeUnavailableError) {
      console.warn('No runtime: use a development build.');
    } else if (error instanceof ModelLoadError) {
      console.warn('The model did not load:', error.message);
    } else if (error instanceof ImageLoadError) {
      console.warn('Invalid pixels:', error.message);
    } else if (error instanceof LabelMapError) {
      console.warn('Labels do not match the model:', error.message);
    } else if (error instanceof InferenceError) {
      console.warn('Inference failed:', error.message);
    } else if (error instanceof OrtVisionError) {
      console.warn('Another vision error:', error.name);
    } else {
      throw error;
    }
  }
}
```

!!! tip "Test `OrtRuntimeUnavailableError` before `ModelLoadError`"
    A missing runtime matches both classes. In the order above the runtime branch comes
    first; reversed, it would never be reached.

## Reference: what else the subpath exports

The building blocks the tasks use internally are public too, for your own pipelines:

| Group | Symbols |
| --- | --- |
| Preprocessing | `letterbox`, `letterboxToTensorData`, `resize`, `resizeToTensorData`, `normalize`, `toFloat32`, `toCHW`, `toTensor`, `toFloat32Tensor`, `writePlanarFloat32`, `zeroTensorData`, `fromCv2`, `toCv2` |
| Postprocessing | `nms`, `batchedNms`, `decodeYolo`, `decodeYoloAnchors`, `decodeYoloSeg`, `softmax`, `topK`, `requireDetections` |
| Graph and metadata | `declaredShapesFrom`, `spatialInputSize`, `resolveInputSize`, `detectionNumClasses`, `segmentationNumClasses`, `classificationNumClasses`, `readModelMetadata`, `modelNames`, `parseNames`, `decodeUtf8` |
| Normalization | `resolveNormalization`, `isUltralyticsClassifier`, `IMAGENET_MEAN`, `IMAGENET_STD`, `IDENTITY_MEAN`, `IDENTITY_STD`, `CUSTOM_NORMALIZATION` |
| Labels | `resolveLabels`, `defaultLabels`, `COCO_CLASSES` |
| Types and utilities | `RGBImage`, `Mask`, `BoundingBox`, `Boxes`, `Probs`, `Masks`, `SpeedTimer`, `TensorBufferPool`, `VisionTask`, `asFloat32Array`, `DEFAULT_TENSOR_TYPE` |
| Luminance | `LUMINANCE_SAMPLE_MAX_EDGE`, `computeImageLuminance`, `isLuminanceAcceptable`, `LowLuminanceError`, `LuminanceSource` |
| Runtime | `loadOrtRuntime`, `isOrtRuntimeAvailable`, `ORT_PACKAGE`, `OrtSession`, `DEFAULT_PROVIDERS`, `DEFAULT_MODEL_CACHE`, `GRAPH_OPTIMIZATION_KEY`, `QUANTIZATION_KEY` and the `Ort*` types |

!!! info "Difference from the web: what was not ported"
    - `DetectClassify` (detect → classify in one model) and `FusionError`.
    - `useCameraStream` and `useLiveLuminance`.
    - Half-precision (`float16`) input and the WASM asset configuration.

## Recap

- Install `onnxruntime-react-native`, register its plugin and use a **development build**;
  `isOrtRuntimeAvailable()` tells you whether the runtime is in the binary.
- `Classifier`, `Detector` and `Segmenter` follow the same cycle: `create()` → `warmup()` →
  `predict(pixels)` → `[0]` → `session.release()`.
- `predict()` takes **pixels** (`PixelData` or `RGBImage`), never a URI.
- The model comes from a URL (downloaded, cached in memory only), a local path (pass
  `metadata` or `labels`) or bytes.
- Vision errors extend `OrtVisionError`; a missing runtime is a `ModelLoadError` that also
  matches `instanceof OrtRuntimeUnavailableError`.
