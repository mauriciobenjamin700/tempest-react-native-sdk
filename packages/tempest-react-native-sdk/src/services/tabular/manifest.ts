import { isOrtRuntimeAvailable } from '../onnx/runtime';
import { fetchModelBytes, type ModelCacheOptions } from './cache';
import { CompactPredictor } from './compact';
import { ModelFetchError } from './exceptions';
import { TabularPredictor } from './predictor';
import type { FeatureRow, TabularPrediction, TabularPredictorOptions } from './types';

/** Manifest schema version this reader was written against. */
export const SUPPORTED_MANIFEST_SCHEMA = 1;

/** Fixed filename inside a package directory. */
export const MANIFEST_FILENAME = 'manifest.json';

/** The graph file and how to check you got it whole. */
export interface ManifestModelFile {
  readonly file: string;
  readonly sha256: string;
  readonly bytes: number;
  readonly gzip_file: string | null;
  readonly gzip_bytes: number | null;
  readonly opset: number;
  readonly dtype: string;
}

/** What the graph expects per row. */
export interface ManifestInput {
  readonly name: string;
  readonly features: number;
  /** Column order used at training time. */
  readonly feature_names: readonly string[];
}

/** What the graph answers. */
export interface ManifestOutput {
  readonly is_classifier: boolean;
  readonly label_output: string;
  readonly probability_output: string | null;
  /** Class labels in score-column order. */
  readonly classes: readonly string[];
}

/** Origin metadata when the package was built from an existing artifact. */
export interface ManifestSource {
  readonly file: string;
  readonly kind: string;
  readonly sha256: string;
  readonly bytes: number;
  readonly sklearn_version: string;
  readonly warnings: readonly string[];
}

/** One file in the package a runtime can load. */
export interface ManifestRuntime {
  readonly kind: 'onnx' | 'compact' | string;
  readonly file: string;
  readonly bytes: number;
  readonly gzip_file: string | null;
  readonly gzip_bytes: number | null;
  readonly sha256: string;
}

/** The package manifest, as written by `edge_pipeline`. */
export interface EdgeManifest {
  readonly schema_version: number;
  readonly name: string;
  readonly version: string;
  readonly created_at: string;
  readonly sdk_version: string;
  readonly estimator: string;
  readonly model: ManifestModelFile;
  readonly input: ManifestInput;
  readonly output: ManifestOutput;
  readonly verified: boolean | null;
  readonly runtimes?: readonly ManifestRuntime[];
  readonly source?: ManifestSource;
  readonly baseline_file: string | null;
  readonly baseline_samples: number;
}

/** Which reader served the package. */
export type TabularRuntime = 'onnx' | 'compact';

/** The shared shape both `TabularPredictor` and `CompactPredictor` satisfy. */
export interface PredictorLike {
  predict(rows: readonly FeatureRow[]): Promise<TabularPrediction>;
  dispose(): Promise<void>;
}

/** A package loaded and ready to answer. */
export interface LoadedEdgePackage {
  readonly manifest: EdgeManifest;
  readonly predictor: PredictorLike;
  readonly runtime: TabularRuntime;
  readonly featureNames: readonly string[];
  readonly classes: readonly string[];
  readonly explain: (probabilities: readonly number[]) => { name: string; score: number }[];
  /** Present when the loader fell back from `onnx` to `compact`. */
  readonly fallbackReason?: string;
}

/** Options for {@link loadEdgePackage}. */
export interface LoadEdgePackageOptions extends TabularPredictorOptions {
  /** Cache model bytes in memory. `true` by default. */
  readonly cache?: boolean | ModelCacheOptions;
  /** Which reader to use. Defaults to `"auto"`. */
  readonly runtime?: TabularRuntime | 'auto';
}

function manifestUrl(directoryUrl: string): string {
  if (directoryUrl.endsWith('.json')) return directoryUrl;
  return directoryUrl.endsWith('/')
    ? `${directoryUrl}${MANIFEST_FILENAME}`
    : `${directoryUrl}/${MANIFEST_FILENAME}`;
}

/**
 * Validates a parsed edge manifest object.
 *
 * Throws {@link ModelFetchError} when `schema_version` is missing or newer than
 * {@link SUPPORTED_MANIFEST_SCHEMA}.
 */
export function validateEdgeManifest(raw: unknown, sourceLabel = 'manifest'): EdgeManifest {
  const manifest = raw as EdgeManifest | null | undefined;
  if (typeof manifest?.schema_version !== 'number') {
    throw new ModelFetchError(`${sourceLabel} is not an edge package manifest (no schema_version).`);
  }
  if (manifest.schema_version > SUPPORTED_MANIFEST_SCHEMA) {
    throw new ModelFetchError(
      `The manifest at ${sourceLabel} uses schema_version ${manifest.schema_version}, ` +
        `and this SDK understands ${SUPPORTED_MANIFEST_SCHEMA}. Upgrade ` +
        'tempest-react-native-sdk before serving this package.',
    );
  }
  return manifest;
}

/**
 * Reads and validates an edge package manifest from a directory or manifest URL.
 */
export async function fetchEdgeManifest(
  directoryUrl: string,
  requestInit?: RequestInit,
): Promise<EdgeManifest> {
  const url = manifestUrl(directoryUrl);
  let response: Response;
  try {
    response = await fetch(url, requestInit);
  } catch (error) {
    throw new ModelFetchError(`Could not read the manifest at ${url}`, {
      cause: error,
    });
  }
  if (!response.ok) {
    throw new ModelFetchError(
      `Could not read the manifest at ${url}: ${response.status} ${response.statusText}`,
    );
  }
  const raw = await response.json();
  return validateEdgeManifest(raw, url);
}

function chooseRuntime(
  manifest: EdgeManifest,
  requested: TabularRuntime | 'auto',
): { runtime: TabularRuntime; fallbackReason?: string } {
  const available = manifest.runtimes ?? [];
  const hasCompact = available.some((entry) => entry.kind === 'compact');

  if (requested === 'compact' && !hasCompact) {
    throw new ModelFetchError(
      `This package carries no compact model (${manifest.name} lists ` +
        `${available.map((entry) => entry.kind).join(', ') || 'onnx'}). ` +
        'Re-export it with edge_pipeline(compact=True), or load it as ONNX.',
    );
  }
  if (requested === 'auto') {
    return { runtime: hasCompact ? 'compact' : 'onnx' };
  }
  if (requested === 'onnx' && !isOrtRuntimeAvailable() && hasCompact) {
    const reason =
      'onnxruntime-react-native is not available; falling back to the compact model runtime.';
    console.warn(`[tabular] ${reason}`);
    return { runtime: 'compact', fallbackReason: reason };
  }
  return { runtime: requested };
}

function fileFor(
  manifest: EdgeManifest,
  runtime: TabularRuntime,
): { file: string; sha256: string } {
  const entry = (manifest.runtimes ?? []).find((item) => item.kind === runtime);
  return entry ?? manifest.model;
}

/**
 * Loads a complete edge package (manifest + model bytes + predictor) using
 * in-memory caching only.
 *
 * When `runtime: "onnx"` is requested but `onnxruntime-react-native` is not
 * available and the package includes a `compact` runtime, falls back to
 * `compact` with `fallbackReason` populated and a console warning.
 */
export async function loadEdgePackage(
  directoryUrl: string,
  options: LoadEdgePackageOptions = {},
): Promise<LoadedEdgePackage> {
  const manifest = await fetchEdgeManifest(directoryUrl);
  const base = directoryUrl.endsWith('/') ? directoryUrl : `${directoryUrl}/`;
  const { runtime, fallbackReason } = chooseRuntime(manifest, options.runtime ?? 'auto');
  const { file } = fileFor(manifest, runtime);
  const modelUrl = `${base}${file}`;

  const cache = options.cache ?? true;
  const source =
    cache === false
      ? modelUrl
      : await fetchModelBytes(modelUrl, typeof cache === 'object' ? cache : {});

  const predictor: PredictorLike =
    runtime === 'compact'
      ? await CompactPredictor.create(source)
      : await TabularPredictor.create(source, {
          providers: options.providers,
          warmup: options.warmup,
          sessionOptions: options.sessionOptions,
        });

  const classes = manifest.output.classes;
  return {
    manifest,
    predictor,
    runtime,
    featureNames: manifest.input.feature_names,
    classes,
    fallbackReason,
    explain: (probabilities: readonly number[]) =>
      probabilities
        .map((score, index) => ({
          name: classes[index] ?? String(index),
          score,
        }))
        .sort((a, b) => b.score - a.score),
  };
}
