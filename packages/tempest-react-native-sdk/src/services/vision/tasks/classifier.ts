/**
 * Image classification task on `onnxruntime-react-native`.
 */

import type { OrtTensor } from '../../onnx/types';

import { type ModelSource, type OrtSessionOptions, OrtSession } from '../session';
import { SpeedTimer } from '../timing';
import { isRemoteModel } from '../../onnx/modelStore';
import { isDevBuild } from '../../utils/devMode';
import { InferenceError } from '../exceptions';
import { type ImageInput, loadImageSource } from '../image';
import { classificationNumClasses, resolveInputSize } from '../graph';
import { modelNames } from '../metadata';
import { type LabelSpec, resolveLabels } from '../labels';
import {
  type Normalization,
  isUltralyticsClassifier,
  resolveNormalization,
} from '../normalization';
import { softmax, topK } from '../classification';
import { asFloat32Array } from '../dtypes';
import { resizeToTensorData, zeroTensorData } from '../preprocess';
import { ClassificationResults, Probs } from '../results';
import { TensorBufferPool, VisionTask } from './base';
import { type ClassProbability, type ClassificationResult, type RGBImage } from '../types';

/** Paths already warned about by {@link warnUnreadMetadata}. */
const warnedPaths = new Set<string>();

/**
 * Say, once per path and only in development, that `"auto"` guessed.
 *
 * The runtime loads a file path natively, so its metadata map never passes
 * through the SDK and `"auto"` cannot tell an Ultralytics export from a
 * torchvision one: it settles on `"imagenet"`. That is silent and wrong for an
 * Ultralytics classifier, which then predicts worse without failing.
 *
 * @param path The model path.
 */
function warnUnreadMetadata(path: string): void {
  if (!isDevBuild() || warnedPaths.has(path)) return;
  warnedPaths.add(path);
  console.warn(
    `[vision] Classifier loaded from a path (${path}) whose metadata cannot be read on React ` +
      'Native, so normalization "auto" fell back to "imagenet". Pass `normalization`, ' +
      '`metadata` (for example `author` and `task` from the export), or load the model as bytes.',
  );
}

export interface ClassifierOptions extends OrtSessionOptions {
  /**
   * Class label spec — see {@link resolveLabels}.
   *
   * Optional: when omitted, the names the export baked into the model are used
   * (Ultralytics writes them as `names` in the metadata map). Only when the
   * model carries none does this fall back to generated `class_<id>` labels.
   * Passing a spec always wins, for a model whose names are wrong or absent.
   */
  readonly labels?: LabelSpec;
  /**
   * Number of classes the model can predict.
   *
   * Optional: inferred from the classification head's declared output shape
   * `(B, nc)`. Pass it to validate that the supplied labels match the model.
   */
  readonly numClasses?: number;
  /**
   * Model input `[width, height]` in pixels.
   *
   * Only used when the model's graph leaves its spatial axes dynamic: a graph
   * that declares a static size always wins, since that is the only shape ONNX
   * Runtime will accept. Defaults to `[224, 224]`.
   */
  readonly inputSize?: readonly [number, number];
  /**
   * Which preprocessing this model expects — see {@link Normalization}.
   *
   * Defaults to `"auto"`, which reads the model's own export metadata and picks
   * `"ultralytics"` (raw `[0, 1]`) for an Ultralytics classification head and
   * `"imagenet"` for everything else.
   */
  readonly normalization?: Normalization;
  /** Per-channel RGB mean, overriding the preset. Defaults to the preset's. */
  readonly mean?: readonly [number, number, number];
  /** Per-channel RGB standard deviation, overriding the preset. */
  readonly std?: readonly [number, number, number];
  /**
   * Whether the model's output still needs a softmax.
   *
   * Left undefined (the default), this reads the model's metadata and answers
   * `false` for an Ultralytics classification export, whose graph already ends
   * in one — applying a second softmax to a probability vector keeps the
   * ranking but flattens the confidences, so the top-1 stays right while every
   * number attached to it is wrong. Detection covers that family; for any other
   * model that already emits probabilities, pass `false` explicitly.
   */
  readonly applySoftmax?: boolean;
}

export interface ClassifierPredictOptions {
  /**
   * If set, the per-class probability list in `results[0].result.probabilities`
   * is truncated to the top-K entries. The bulk `probs` view always exposes
   * the full vector.
   */
  readonly topK?: number;
}

/**
 * Image classifier wrapping an ONNX model with ImageNet-style preprocessing.
 *
 * `predict()` returns `Promise<ClassificationResults[]>` (length 1 for a
 * single image), mirroring Ultralytics' API. The envelope exposes a `probs`
 * collection (`top1`, `top1conf`, `top5`, `top5conf`, `data`) plus the
 * legacy per-class probability list with names already resolved.
 *
 * Defaults: 224×224 RGB input, `float32` normalized with ImageNet mean/std,
 * NCHW layout, batch size 1, softmax applied to the raw output.
 *
 * On React Native `predict()` takes pixels ({@link ImageInput}), not a URI,
 * and the model is a URL, a local path or bytes — see {@link ModelSource}.
 * Needs `onnxruntime-react-native` and a development build.
 *
 * @example
 * ```typescript
 * const clf = await Classifier.create('https://example.com/models/resnet50.onnx', {
 *   labels: imagenetLabels,
 * });
 * const r = (await clf.predict({ data: rgba, width, height }))[0];
 * console.log(r.cls, r.conf, r.name);
 * console.log(r.probs.top5, r.probs.top5conf);
 * ```
 */
export class Classifier extends VisionTask {
  private constructor(
    session: OrtSession,
    private readonly _labels: readonly string[],
    private readonly _names: Readonly<Record<number, string>>,
    private readonly _inputSize: readonly [number, number],
    private readonly _mean: readonly [number, number, number],
    private readonly _std: readonly [number, number, number],
    private readonly _applySoftmax: boolean,
    private readonly _normalization: string,
  ) {
    super(session);
  }

  /**
   * Whether a softmax is applied to the model's output before ranking.
   *
   * Resolved once at construction. Worth reading when confidences look
   * compressed: a second softmax over an already-normalized vector leaves the
   * ordering intact and the numbers meaningless, which is invisible to any check
   * that only looks at the predicted class.
   */
  get appliesSoftmax(): boolean {
    return this._applySoftmax;
  }

  /**
   * Which preprocessing this classifier applies to every image.
   *
   * One of the {@link Normalization} preset names, or `"custom"` when the caller
   * supplied `mean`/`std` directly. Worth reading when a model underperforms:
   * feeding a classifier a differently prepared tensor than it was trained on
   * degrades it without throwing anything, so "what does this assume" is the
   * first question.
   */
  get normalization(): string {
    return this._normalization;
  }

  private readonly _buffers = new TensorBufferPool();

  /**
   * Run the model once on a zero tensor, paying one-time costs up front.
   *
   * The first inference of a session is not representative: the runtime
   * allocates its arenas and picks kernels on it, which on a phone can turn the
   * first frame into a long pause while every later frame is fast. Calling this
   * while a loading indicator is still up moves that cost somewhere the user is
   * already waiting.
   *
   * @param runs How many warm-up inferences to run. Default `1`.
   */
  async warmup(runs: number = 1): Promise<void> {
    const [tw, th] = this._inputSize;
    for (let i = 0; i < runs; i++) {
      const tensor = this._session.tensor(zeroTensorData(tw, th), [1, 3, th, tw]);
      await this._session.run({ [this._session.inputName]: tensor });
    }
  }

  /**
   * Load the model, resolve labels, and settle the preprocessing.
   *
   * @param model The model source — an `http(s)` URL (downloaded), a local
   *   file path, or the bytes; see {@link ModelSource}.
   * @param options Labels, input size, normalization, and session options.
   * @throws {RangeError} If `normalization` names an unknown preset, or names
   *   one while `mean`/`std` are also given.
   * @throws {ModelLoadError} When the model cannot be loaded, or
   *   `onnxruntime-react-native` is missing.
   */
  static async create(model: ModelSource, options: ClassifierOptions = {}): Promise<Classifier> {
    const session = await OrtSession.create(model, options);
    const normalization = resolveNormalization(session.metadata, {
      normalization: options.normalization,
      mean: options.mean,
      std: options.std,
    });
    if (
      (options.normalization ?? 'auto') === 'auto' &&
      options.mean === undefined &&
      options.std === undefined &&
      Object.keys(session.metadata).length === 0 &&
      typeof model === 'string' &&
      !isRemoteModel(model)
    ) {
      warnUnreadMetadata(model);
    }
    const numClasses =
      options.numClasses ?? classificationNumClasses(session.outputShape) ?? undefined;
    const labels = resolveLabels(options.labels ?? modelNames(session.metadata), {
      numClasses,
    });
    const names: Record<number, string> = {};
    for (let i = 0; i < labels.length; i++) {
      names[i] = labels[i] as string;
    }
    return new Classifier(
      session,
      labels,
      names,
      resolveInputSize({
        graphShape: session.inputShape,
        requested: options.inputSize,
        fallback: [224, 224],
      }),
      normalization.mean,
      normalization.std,
      options.applySoftmax ?? !isUltralyticsClassifier(session.metadata),
      normalization.name,
    );
  }

  /** Class labels indexed by class id. */
  get labels(): readonly string[] {
    return this._labels;
  }

  /** Class id → class name dict (matches Ultralytics' `model.names`). */
  get names(): Readonly<Record<number, string>> {
    return this._names;
  }

  /**
   * The `[width, height]` this task preprocesses to.
   *
   * Resolved at creation time from the model's graph when it declares a static
   * input, so reading it back tells you the resolution inference really runs at
   * — not merely what was requested.
   */
  get inputSize(): readonly [number, number] {
    return this._inputSize;
  }

  /** Number of classes the model can predict. */
  get numClasses(): number {
    return this._labels.length;
  }

  /** Alias for {@link predict} (parity with PyTorch `nn.Module.__call__`). */
  async call(
    image: ImageInput,
    options: ClassifierPredictOptions = {},
  ): Promise<ClassificationResults[]> {
    return this.predict(image, options);
  }

  /**
   * Run classification on a single image.
   *
   * @throws {InferenceError} When the run fails, the graph has no readable
   *   output, or the output holds no probabilities.
   */
  async predict(
    image: ImageInput,
    options: ClassifierPredictOptions = {},
  ): Promise<ClassificationResults[]> {
    const timer = new SpeedTimer();
    const path: string | null = null;
    const { image: original } = loadImageSource(image);
    timer.stage('load');
    const { tensor, data } = this._preprocess(original);
    timer.stage('preprocess');
    let outputs: Record<string, OrtTensor>;
    try {
      outputs = await this._session.run({ [this._session.inputName]: tensor });
    } finally {
      this._buffers.give(data);
    }
    timer.stage('inference');
    const firstOutputName = this._session.outputNames[0];
    if (firstOutputName === undefined) {
      throw new InferenceError('Classifier model has no outputs.');
    }
    const raw = outputs[firstOutputName];
    if (raw === undefined) {
      throw new InferenceError(`Classifier model output ${firstOutputName} missing from run() result.`);
    }
    const fullProbs = this._postprocess(asFloat32Array(raw.data));

    const { indices, values } = topK(fullProbs, options.topK ?? null);
    const probabilities: ClassProbability[] = [];
    for (let i = 0; i < indices.length; i++) {
      const id = indices[i] as number;
      const className = this._labels[id] ?? `class_${id}`;
      probabilities.push({
        classId: id,
        className,
        probability: values[i] as number,
        cls: id,
        name: className,
        conf: values[i] as number,
      });
    }
    if (probabilities.length === 0) {
      throw new InferenceError('Classifier produced no probabilities (empty output).');
    }

    const top = probabilities[0] as ClassProbability;
    const result: ClassificationResult = {
      classId: top.classId,
      className: top.className,
      confidence: top.probability,
      cls: top.classId,
      name: top.className,
      conf: top.probability,
      image: original,
      probabilities,
    };

    const orig: readonly [number, number] = [original.height, original.width];
    const probs = new Probs(fullProbs);
    timer.stage('postprocess');
    return [
      new ClassificationResults(probs, result, this._names, original, orig, path, timer.speed()),
    ];
  }

  /**
   * Resize and pack the image into the tensor the model expects.
   *
   * Fills a buffer kept from the previous run when one is free, so a camera
   * loop does not allocate a new input tensor every frame. The buffer goes back
   * to the pool only after the run resolves.
   *
   * @param image The decoded input.
   * @returns The tensor and the buffer behind it.
   */
  private _preprocess(image: RGBImage): { tensor: OrtTensor; data: Float32Array } {
    const [tw, th] = this._inputSize;
    const { data } = resizeToTensorData(image, tw, th, this._mean, this._std, this._buffers.take());
    return { tensor: this._session.tensor(data, [1, 3, th, tw]), data };
  }

  private _postprocess(raw: Float32Array): Float32Array {
    return this._applySoftmax ? softmax(raw) : new Float32Array(raw);
  }
}
