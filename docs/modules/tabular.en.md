# Tabular (scikit-learn on the phone)

A scikit-learn model answering **on the phone itself**, with no inference server and without
sending user data anywhere, offline included. The `tempest-react-native-sdk/tabular` subpath
runs the model that
[`tempest-fastapi-sdk`](https://mauriciobenjamin700.github.io/tempest-fastapi-sdk/recipes/modelops/)
exports: the same file and the same contract as `tempest-react-sdk/tabular` on the web.

```tsx
import { loadEdgePackage } from 'tempest-react-native-sdk/tabular';

export async function scoreRisk() {
  const pkg = await loadEdgePackage('https://cdn.example.com/models/risk');
  const { probabilities } = await pkg.predictor.predict([[42, 1, 3200, 0.7]]);
  const ranked = pkg.explain(probabilities[0] ?? []);
  console.log(pkg.runtime, pkg.manifest.version, pkg.featureNames, ranked[0]?.name);
  if (pkg.fallbackReason) console.warn(pkg.fallbackReason);
}
```

The module **trains** nothing. It runs a model trained in Python and exported with
`tempest-fastapi-sdk`'s `edge_pipeline`, which writes a **directory**:

```text
risk/
├── risk.onnx          the model in ONNX
├── risk.tmc           the same model, compact format (with compact=True)
├── baseline.json      training-data reference
└── manifest.json      the contract: columns, classes, version, sha256
```

Publish that directory on a static server (CDN, bucket) and point `loadEdgePackage` at it.

## Two routes: no runtime, or ONNX

| Route | Class | Needs | Covers |
| --- | --- | --- | --- |
| **Compact** | `CompactPredictor` | nothing beyond the SDK, works in Expo Go | linear (logistic, linear, ridge, SGD, linear SVC), tree, forest, extra-trees and the regressors of those families, with `StandardScaler`/`MinMaxScaler` in a Pipeline |
| **ONNX** | `TabularPredictor`, `useTabularPredictor` | `onnxruntime-react-native` + development build | any `ai.onnx.ml` graph scikit-learn exports (gradient boosting, MLP…) |

For the ONNX route, install the optional peer dependency, register its plugin in `app.json`
and make a development build:

```bash
npx expo install onnxruntime-react-native
npx expo run:android   # or: npx expo run:ios / eas build --profile development
```

```json title="app.json"
{
  "expo": {
    "plugins": ["onnxruntime-react-native"]
  }
}
```

To check model `sha256` digests (on by default in `loadEdgePackage`), also install
`expo-crypto`:

```bash
npx expo install expo-crypto
```

!!! tip "Export with `compact=True` whenever the model fits"
    The compact route is plain JavaScript arithmetic: no native binary, no development build,
    no weight in the app. The Python exporter compares the file with scikit-learn's own
    predictions and **refuses to write it** if they disagree. And the file is data, never
    code.

`isOrtRuntimeAvailable()`, `ORT_PACKAGE` and `OrtRuntimeUnavailableError` are exported here
too, with the behavior described in [Vision](vision.md#installation).

## Edge package: `loadEdgePackage`

`loadEdgePackage(directoryUrl, options)` reads `manifest.json`, validates it, picks the
runtime, downloads the model, checks its size and `sha256`, and returns a ready predictor.

```tsx
import { useEffect, useState } from 'react';

import { loadEdgePackage, type LoadedEdgePackage } from 'tempest-react-native-sdk/tabular';

export function useEdgePackage(url: string): LoadedEdgePackage | null {
  const [pkg, setPkg] = useState<LoadedEdgePackage | null>(null);
  useEffect(() => {
    let alive = true;
    let loaded: LoadedEdgePackage | null = null;
    void loadEdgePackage(url, { runtime: 'onnx' }).then((value) => {
      loaded = value;
      if (alive) setPkg(value);
      else void value.predictor.dispose();
    });
    return () => {
      alive = false;
      void loaded?.predictor.dispose();
    };
  }, [url]);
  return pkg;
}
```

`directoryUrl` can be the directory (`.../risk` or `.../risk/`) or
`.../risk/manifest.json` itself (`MANIFEST_FILENAME`).

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `runtime` | `'auto' \| 'onnx' \| 'compact'` | `'auto'` | `'auto'` uses the compact model when the package has one, ONNX otherwise. |
| `verifyIntegrity` | `boolean` | `true` | Check the `bytes` and `sha256` the manifest declares. |
| `cache` | `boolean \| ModelCacheOptions` | `true` | Keep the model bytes in memory. |
| `providers` | `readonly string[]` | `['cpu']` | Providers for the ONNX route. |
| `warmup` | `boolean` | `true` | One throwaway inference at creation (ONNX route). |
| `sessionOptions` | `Record<string, unknown>` | — | Forwarded to `InferenceSession.create`. |
| `requestInit` | `RequestInit` | — | `fetch` options (`headers`, `credentials`) sent with **every** request of the load: the manifest, the model bytes and the predictor's download. A `requestInit` inside `cache` wins for the model bytes. |

A model behind an authenticated endpoint:

```tsx
import { loadEdgePackage } from 'tempest-react-native-sdk/tabular';

export async function loadPrivateModel(token: string) {
  return loadEdgePackage('https://api.example.com/models/risk', {
    requestInit: { headers: { Authorization: `Bearer ${token}` } },
  });
}
```

A network failure (`TypeError: Network request failed`) on any request of the load arrives
as `ModelFetchError`, with the original error as `cause`.

The result, `LoadedEdgePackage`:

| Field | Type | What it is |
| --- | --- | --- |
| `manifest` | `EdgeManifest` | The validated manifest. |
| `predictor` | `PredictorLike` | `predict(rows)` and `dispose()`, compact or ONNX alike. |
| `runtime` | `'onnx' \| 'compact'` | Which reader served the package. |
| `featureNames` | `readonly string[]` | The training column order. |
| `classes` | `readonly string[]` | The classes, in score-column order. |
| `explain(probabilities)` | `{ name, score }[]` | One row's probabilities, named and sorted from highest to lowest. |
| `fallbackReason` | `string \| undefined` | Set when the loader fell back from `onnx` to `compact`. |

!!! warning "Column order is the field that saves you"
    A model fed the right features **in the wrong order** answers confidently and wrong, and
    no runtime check catches it. Build the row from `pkg.featureNames`, not from the order of
    your form fields.

!!! info "Falling back to compact"
    With `runtime: 'onnx'`, if `onnxruntime-react-native` is not in the binary (Expo Go) and
    the package has a `.tmc`, the loader uses the compact model, sets `fallbackReason` and
    writes a `console.warn`. Without a `.tmc`, creation fails with `ModelLoadError`. Asking
    for `runtime: 'compact'` on a package without a `.tmc` throws `ModelFetchError`.

### Integrity: `sha256` and `verifyIntegrity`

The cache is keyed by URL. Without a check, a model republished under the same name would
keep answering with the old bytes next to a new manifest. So with `verifyIntegrity: true`
(the default) the loader:

1. compares the length with the manifest's `bytes` (when greater than zero);
2. computes the bytes' SHA-256 (when the manifest declares `sha256`), with `expo-crypto` or,
   without it, with `crypto.subtle`;
3. on a mismatch, downloads once more bypassing the cache; if it still does not match, throws
   `ModelFetchError`.

Without `expo-crypto` and without `crypto.subtle`, the check cannot run and throws
`ModelIntegrityUnavailableError`. Install `expo-crypto`, or pass `verifyIntegrity: false`
deliberately.

```tsx
import {
  loadEdgePackage,
  ModelFetchError,
  ModelIntegrityUnavailableError,
} from 'tempest-react-native-sdk/tabular';

export async function loadSafely() {
  try {
    return await loadEdgePackage('https://cdn.example.com/models/risk');
  } catch (error) {
    if (error instanceof ModelIntegrityUnavailableError) {
      console.warn('Install expo-crypto or pass verifyIntegrity: false.');
    } else if (error instanceof ModelFetchError) {
      console.warn('Manifest or model unreachable or invalid:', error.message);
    } else {
      throw error;
    }
    return null;
  }
}
```

!!! warning "`ModelIntegrityUnavailableError` extends `ModelFetchError`"
    Test the subclass **first**, as in the example; the other way round, the
    `ModelFetchError` branch swallows both.

### Checking the version without downloading the model

`fetchEdgeManifest(directoryUrl, requestInit?)` downloads only the manifest (a few hundred
bytes) and validates it. `version` is derived from the content: republishing the same bytes
does not look like a new version.

```tsx
import { fetchEdgeManifest, validateEdgeManifest } from 'tempest-react-native-sdk/tabular';

export async function checkForUpdate(installedVersion: string) {
  const manifest = await fetchEdgeManifest('https://cdn.example.com/models/risk');
  if (manifest.version !== installedVersion) {
    console.log(`New version: ${manifest.version}`);
  }
  const bundled = validateEdgeManifest(require('./assets/models/risk/manifest.json'), 'risk (asset)');
  console.log(bundled.input.feature_names);
}
```

`validateEdgeManifest(raw, sourceLabel?)` validates a manifest you already have (from a JSON
asset, for example) and throws `ModelFetchError` when:

- `schema_version` is missing, not an integer, below 1, or above `SUPPORTED_MANIFEST_SCHEMA`
  (a package from a newer SDK is **refused**, with the instruction to upgrade);
- the model or a runtime file path is absolute, contains `..` or `://`;
- `bytes` is not an integer `>= 0`, or `sha256` is not 64 hex characters;
- `input.feature_names` or `output.classes` is missing.

Unknown fields are ignored: a compatible addition breaks nothing.

!!! info "Difference from the web"
    The web keeps models in Cache Storage, which survives across launches. On React Native the
    cache is **in memory only** (the SDK does not depend on `expo-file-system`). For an app
    that has to work offline from the very first launch, ship the model as an asset and use
    `CompactPredictor` or `TabularPredictor` with the bytes or the local path.

## `CompactPredictor`: no runtime

```tsx
import { CompactPredictor } from 'tempest-react-native-sdk/tabular';

export async function predictCompact() {
  const predictor = await CompactPredictor.create('https://cdn.example.com/models/risk.tmc');
  const { labels, probabilities, ms } = await predictor.predict([[5.1, 3.5, 1.4, 0.2]]);
  console.log(labels[0], probabilities[0], ms, predictor.info.featureNames);
}
```

- `CompactPredictor.create(source, requestInit?)`: `source` is a URL (downloaded with
  `fetch`) or the bytes (`ArrayBuffer`/`Uint8Array`). For a bundled `.tmc`, read its bytes
  with `expo-file-system` or `expo-asset` and pass them.
- `predict(rows)`: one array per row, in training order. A single row is still wrapped:
  `[[...]]`.
- `dispose()`: releases nothing; it exists so you can swap predictors without an `if`.
- `info` (`CompactPredictorInfo`): `kind` (`'linear'` or `'tree_ensemble'`), `classes`,
  `numFeatures`, `featureNames`, `numTrees`, `isClassifier`, `estimator`.

It throws `ModelFetchError` when the URL cannot be downloaded and `CompactFormatError` when the
bytes are not a `.tmc` (for example, an `.onnx` passed by mistake) or use a layout newer than
`SUPPORTED_COMPACT_SCHEMA`.

## `TabularPredictor`: ONNX

```tsx
import { TabularPredictor } from 'tempest-react-native-sdk/tabular';

export async function predictOnnx() {
  const predictor = await TabularPredictor.create('https://cdn.example.com/models/risk.onnx', {
    providers: ['cpu'],
    warmup: true,
  });
  const { labels, probabilities } = await predictor.predict([
    [5.1, 3.5, 1.4, 0.2],
    [6.7, 3.0, 5.2, 2.3],
  ]);
  console.log(labels, probabilities, predictor.info.numFeatures, predictor.info.isClassifier);
  await predictor.dispose();
}
```

`TabularPredictor.create(source, options)` accepts an `http(s)` URL (downloaded, **not**
cached; use `useTabularPredictor` or `fetchModelBytes` to cache), a local path or `file://`
URI, or the bytes.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `providers` | `readonly string[]` | `['cpu']` (`DEFAULT_TABULAR_PROVIDERS`) | The `cpu` provider implements scikit-learn's `ai.onnx.ml` operators. |
| `warmup` | `boolean` | `true` | Runs a row of zeros at creation; warm-up failures are ignored. |
| `sessionOptions` | `Record<string, unknown>` | — | Forwarded to `InferenceSession.create`. |
| `requestInit` | `RequestInit` | — | `fetch` options used when `source` is a URL. Ignored for paths and bytes. |

`info` (`TabularPredictorInfo`) describes the graph: `inputName`, `numFeatures` (or `null`
when the graph does not declare it), `outputNames`, `labelOutput`, `probabilityOutput`,
`isClassifier` and `providers`. `warmup()` runs the warm-up by hand (the spelling of the
`/vision` tasks and of the `warmup` option; `warmUp()` stays as a `@deprecated` alias) and
`dispose()` frees the native session.

What the predictor handles for you:

- **`int64` labels** arrive from the runtime as `bigint` and are converted to `number`; string
  labels stay strings (`PredictedLabel = number | string`).
- **Which output is which:** a classifier returns `label` and `probabilities`; a regressor, a
  single `variable`. Outputs are matched by name, not position. For a regressor,
  `probabilities` is empty.
- **ZipMap outputs** (a sequence of maps) are reported with the export flag that fixes them.

!!! warning "Without the runtime, `create()` throws `ModelLoadError`"
    As in `/vision` and on the web, a missing `onnxruntime-react-native` surfaces as
    `ModelLoadError`, with the `OrtRuntimeUnavailableError` as its `cause` and a hint to
    export with `compact=True`. `error instanceof OrtRuntimeUnavailableError` is `true` too.

## `useTabularPredictor`: in a component

The hook loads the model, keeps it for the component's lifetime and frees it on unmount.

```tsx
import { useState } from 'react';
import { Button, Text, View } from 'react-native';

import { useTabularPredictor } from 'tempest-react-native-sdk/tabular';

const RISK_MODEL = 'https://cdn.example.com/models/risk-v3.onnx';

export function RiskWidget() {
  const { predict, isReady, status, error, reload } = useTabularPredictor(RISK_MODEL);
  const [score, setScore] = useState<number | null>(null);

  const onPress = async () => {
    const { probabilities } = await predict([[42, 1, 3200, 0.7]]);
    setScore(probabilities[0]?.[1] ?? null);
  };

  if (status === 'error') {
    return <Button title={`Try again (${error?.message})`} onPress={reload} />;
  }
  return (
    <View>
      <Button title="Score risk" disabled={!isReady} onPress={onPress} />
      {score !== null && <Text>Risk: {(score * 100).toFixed(1)}%</Text>}
    </View>
  );
}
```

| Parameter / return | Type | Description |
| --- | --- | --- |
| `source` | `TabularModelSource \| null` | URL, path or bytes. `null` holds off loading (`status: 'idle'`). |
| `options` | `UseTabularPredictorOptions` | The `TabularPredictor` options, plus `cache` (`boolean \| ModelCacheOptions`, on by default for URLs). |
| `predictor` | `TabularPredictor \| null` | The loaded predictor. |
| `status` | `'idle' \| 'loading' \| 'ready' \| 'error'` | Where the load is. |
| `error` | `Error \| null` | Why it failed. |
| `isReady` | `boolean` | Ready for `predict`. |
| `predict(rows)` | `Promise<TabularPrediction>` | Rejects with `PredictorNotReadyError` when called before ready: gate on `isReady`. |
| `reload()` | `() => void` | Load again, for example after a failure. |

!!! tip "Declare the source outside render"
    The hook reloads when `source` changes identity. A constant URL (like `RISK_MODEL`) is
    stable; bytes (`Uint8Array`) created in the component body would reload the model on every
    render. Keep them in a `useMemo` or in state.

## The result: `TabularPrediction`

| Field | Type | What it is |
| --- | --- | --- |
| `labels` | `readonly (number \| string)[]` | Predicted class or regressed value, per row. |
| `probabilities` | `readonly (readonly number[])[]` | Per-class scores, per row; empty for a regressor. |
| `numRows` | `number` | Rows predicted. |
| `ms` | `number` | Inference duration in milliseconds. |

## In-memory model cache

```tsx
import {
  cacheModelBytes,
  clearModelCache,
  fetchModelBytes,
  isModelCached,
} from 'tempest-react-native-sdk/tabular';

export async function manageCache(bytes: Uint8Array) {
  const url = 'https://cdn.example.com/models/risk.onnx';
  await cacheModelBytes(url, bytes);
  console.log(await isModelCached(url));
  const fresh = await fetchModelBytes(url, { revalidate: true });
  console.log(fresh.byteLength);
  await clearModelCache(url);
  await clearModelCache();
}
```

| Function | Description |
| --- | --- |
| `fetchModelBytes(url, options)` | From the cache when present, from the network otherwise. With `revalidate: true`, network first and the cache as a fallback. Throws `ModelFetchError` with neither network nor cache. |
| `isModelCached(url, cacheName?)` | Whether the bytes are cached. |
| `cacheModelBytes(url, bytes, cacheName?)` | Store bytes you already have (from an asset) under the `url` key. |
| `clearModelCache(url?, cacheName?)` | Remove one model, or the whole bucket without `url`. |

`ModelCacheOptions`: `cacheName` (default `DEFAULT_MODEL_CACHE`, `'tempest-tabular-models'`),
`revalidate`, `requestInit` and `onProgress(loaded, total)`.

!!! info "Difference from the web"
    React Native's `fetch` does not stream bodies, so `onProgress` is called once, at the end,
    with `loaded === total`. And the cache is gone when the JS bundle reloads.
    `configureOrtAssets` and the web's minimal-runtime `.ort` route do not exist here.

## Errors

All of them extend `TabularError` and have a literal `name`, which survives minification.

| Error | When |
| --- | --- |
| `ModelFetchError` | Manifest or model cannot be downloaded (network failures included), invalid manifest, integrity mismatch, a package without `.tmc` requested as compact. |
| `ModelIntegrityUnavailableError` | There is a `sha256` to check and neither `expo-crypto` nor `crypto.subtle` is available. Extends `ModelFetchError`. |
| `ModelLoadError` | The runtime is missing (then it also matches `instanceof OrtRuntimeUnavailableError`) or rejected the model. |
| `PredictorNotReadyError` | `useTabularPredictor`'s `predict` called before the model loaded. Native only: the web throws `Error`. |
| `UnsupportedGraphError` | The runtime has no kernels for the graph's operators (a reduced build without `ai.onnx.ml`). |
| `CompactFormatError` | The bytes are not a `.tmc`, or use a newer layout. |
| `FeatureShapeError` | Empty batch, ragged rows, or the wrong number of columns. |
| `InferenceError` | The session ran but its output could not be read. |

```tsx
import { FeatureShapeError, TabularError, TabularPredictor } from 'tempest-react-native-sdk/tabular';

export async function safePredict(predictor: TabularPredictor) {
  try {
    await predictor.predict([[1, 2]]);
  } catch (error) {
    if (error instanceof FeatureShapeError) {
      console.warn('Row with the wrong number of columns:', error.message);
    } else if (error instanceof TabularError) {
      console.warn(error.name, error.message);
    } else {
      throw error;
    }
  }
}
```

## Recap

- Export with `edge_pipeline(..., compact=True)` and load with `loadEdgePackage(url)`: the
  compact route needs no runtime and no development build.
- For graphs the compact format does not cover, install `onnxruntime-react-native` and use
  `TabularPredictor` or `useTabularPredictor`.
- Build rows in `pkg.featureNames` order.
- The manifest's `sha256` is checked by default; install `expo-crypto`.
- The cache is in memory only; for offline from the first launch, ship the model.
