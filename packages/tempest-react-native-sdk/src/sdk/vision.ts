/**
 * `tempest-react-native-sdk/vision` entry.
 *
 * On-device inference runs on `onnxruntime-react-native`, an optional peer
 * dependency loaded on first use: without it this entry still bundles and the
 * pure-JS helpers work, while creating a task rejects with `ModelLoadError`
 * (which also matches `instanceof OrtRuntimeUnavailableError`).
 */
export {
  batchedNms,
  decodeYolo,
  decodeYoloAnchors,
  nms,
  type DecodedAnchors,
  type DecodedDetection,
  type DecodeYoloAnchorsOptions,
  type DecodeYoloOptions,
} from '../services/vision/detection';
export { BoundingBox } from '../services/vision/boundingBox';
export {
  COCO_CLASSES,
  defaultLabels,
  resolveLabels,
  type LabelSpec,
  type ResolveLabelsOptions,
} from '../services/vision/labels';
export {
  CUSTOM_NORMALIZATION,
  IDENTITY_MEAN,
  IDENTITY_STD,
  IMAGENET_MEAN,
  IMAGENET_STD,
  isUltralyticsClassifier,
  resolveNormalization,
  type Normalization,
  type ResolvedNormalization,
} from '../services/vision/normalization';
export {
  ImageLoadError,
  InferenceError,
  LabelMapError,
  ModelLoadError,
  NoDetectionsError,
  OrtVisionError,
  ProviderNotAvailableError,
} from '../services/vision/exceptions';
export { softmax, topK, type TopKResult } from '../services/vision/classification';
export {
  EXECUTORCH_BLOB_UTIL_PACKAGE,
  EXECUTORCH_PACKAGE,
  ExecuTorchRuntimeUnavailableError,
  isExecuTorchRuntimeAvailable,
  loadExecuTorchRuntime,
} from '../services/executorch/runtime';
export {
  type ExecuTorchCvModuleLike,
  type ExecuTorchRuntime,
  type ExecuTorchTaskFactoryLike,
} from '../services/executorch/types';
export {
  isOrtRuntimeAvailable,
  loadOrtRuntime,
  ORT_PACKAGE,
  OrtRuntimeUnavailableError,
} from '../services/onnx/runtime';
export {
  type OrtInferenceSession,
  type OrtRuntime,
  type OrtTensor,
  type OrtTensorConstructor,
  type OrtTensorData,
  type OrtTensorType,
  type OrtValueMetadata,
} from '../services/onnx/types';
export {
  DEFAULT_MODEL_CACHE,
  DEFAULT_PROVIDERS,
  GRAPH_OPTIMIZATION_KEY,
  OrtSession,
  QUANTIZATION_KEY,
  type ModelSource,
  type OrtSessionOptions,
  type ProviderSpec,
} from '../services/vision/session';
export {
  classificationNumClasses,
  declaredShapesFrom,
  detectionNumClasses,
  resolveInputSize,
  segmentationNumClasses,
  spatialInputSize,
  type DeclaredDim,
  type DeclaredShape,
  type ResolveInputSizeOptions,
} from '../services/vision/graph';
export { asFloat32Array, DEFAULT_TENSOR_TYPE } from '../services/vision/dtypes';
export { decodeUtf8, modelNames, parseNames, readModelMetadata } from '../services/vision/metadata';
export { SpeedTimer, type Speed } from '../services/vision/timing';
export {
  Mask,
  RGBImage,
  type ClassificationResult,
  type ClassProbability,
  type DetectionResult,
  type SegmentationResult,
} from '../services/vision/types';
export {
  Boxes,
  ClassificationResults,
  DetectionResults,
  Masks,
  Probs,
  SegmentationResults,
} from '../services/vision/results';
export {
  computeImageLuminance,
  isLuminanceAcceptable,
  LUMINANCE_SAMPLE_MAX_EDGE,
  LowLuminanceError,
  type LuminanceSource,
} from '../services/capture/luminance';
export {
  loadImage,
  type ImageInput,
  type PixelData,
  type PixelFormat,
} from '../services/vision/image';
export {
  fromCv2,
  letterbox,
  letterboxToTensorData,
  normalize,
  resize,
  resizeToTensorData,
  toCHW,
  toCv2,
  toFloat32,
  toFloat32Tensor,
  toTensor,
  writePlanarFloat32,
  zeroTensorData,
  type FusedLetterboxResult,
  type FusedResizeResult,
  type LetterboxResult,
} from '../services/vision/preprocess';
export {
  decodeYoloSeg,
  type DecodedSegmentation,
  type DecodeYoloSegOptions,
} from '../services/vision/segmentation';
export { requireDetections, TensorBufferPool, VisionTask } from '../services/vision/tasks/base';
export {
  Classifier,
  type ClassifierOptions,
  type ClassifierPredictOptions,
} from '../services/vision/tasks/classifier';
export {
  Detector,
  type DetectorHead,
  type DetectorOptions,
  type DetectorPredictOptions,
} from '../services/vision/tasks/detector';
export {
  Segmenter,
  type SegmenterHead,
  type SegmenterOptions,
  type SegmenterPredictOptions,
} from '../services/vision/tasks/segmenter';
