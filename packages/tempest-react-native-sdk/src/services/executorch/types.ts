/**
 * Minimal structural view of `react-native-executorch` for the experimental
 * on-device computer vision spike (#125).
 *
 * The package is never imported statically so apps that stay on ONNX (or run
 * inside Expo Go) do not pull it into their bundle. Verify these shapes
 * against the installed native build before promoting the spike beyond
 * experimental status.
 */
export interface ExecuTorchCvModuleLike {
  forward?: (...args: unknown[]) => Promise<unknown>;
  delete?: () => void;
}

/** Structural contract for a task namespace or class exposed by `react-native-executorch`. */
export interface ExecuTorchTaskFactoryLike {
  fromModelName?: (...args: unknown[]) => Promise<ExecuTorchCvModuleLike>;
}

/** Minimal namespace shape checked by the lazy loader. */
export interface ExecuTorchRuntime {
  /** Low-level runtime module class, when exposed on the package root. */
  ExecutorchModule?: unknown;
  /** Image classification module factory/class. */
  ClassificationModule?: ExecuTorchTaskFactoryLike;
  /** Object detection module factory/class. */
  ObjectDetectionModule?: ExecuTorchTaskFactoryLike;
  /** Semantic segmentation module factory/class. */
  SemanticSegmentationModule?: ExecuTorchTaskFactoryLike;
}
