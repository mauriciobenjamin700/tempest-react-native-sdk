/**
 * `tempest-react-native-sdk/tabular` entry.
 *
 * `TabularPredictor` and `useTabularPredictor` run on `onnxruntime-react-native`,
 * an optional peer dependency loaded on first use; `CompactPredictor` needs no
 * runtime at all.
 */
export {
  CompactFormatError,
  FeatureShapeError,
  InferenceError,
  ModelFetchError,
  ModelLoadError,
  PredictorNotReadyError,
  TabularError,
  UnsupportedGraphError,
} from '../services/tabular/exceptions';
export {
  CompactPredictor,
  SUPPORTED_COMPACT_SCHEMA,
  type CompactKind,
  type CompactPredictorInfo,
} from '../services/tabular/compact';
export {
  type FeatureRow,
  type PredictedLabel,
  type TabularModelSource,
  type TabularPrediction,
  type TabularPredictorInfo,
  type TabularPredictorOptions,
} from '../services/tabular/types';
export {
  cacheModelBytes,
  clearModelCache,
  DEFAULT_MODEL_CACHE,
  fetchModelBytes,
  isModelCached,
  type ModelCacheOptions,
} from '../services/tabular/cache';
export { DEFAULT_TABULAR_PROVIDERS, TabularPredictor } from '../services/tabular/predictor';
export {
  useTabularPredictor,
  type TabularPredictorStatus,
  type UseTabularPredictorOptions,
  type UseTabularPredictorResult,
} from '../services/tabular/useTabularPredictor';
export {
  MANIFEST_FILENAME,
  ModelIntegrityUnavailableError,
  SUPPORTED_MANIFEST_SCHEMA,
  fetchEdgeManifest,
  loadEdgePackage,
  validateEdgeManifest,
  type EdgeManifest,
  type LoadEdgePackageOptions,
  type LoadedEdgePackage,
  type ManifestInput,
  type ManifestModelFile,
  type ManifestOutput,
  type ManifestRuntime,
  type ManifestSource,
  type PredictorLike,
  type TabularRuntime,
} from '../services/tabular/manifest';
export {
  isOrtRuntimeAvailable,
  ORT_PACKAGE,
  OrtRuntimeUnavailableError,
} from '../services/onnx/runtime';
