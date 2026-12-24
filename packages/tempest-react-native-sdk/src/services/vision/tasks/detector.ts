/**
 * Object detection task using anchor-free YOLO ONNX models (v8/v9/v10/v11/v12).
 */

import type { OrtTensor } from '../../onnx/types';

import { type ModelSource, type OrtSessionOptions, OrtSession } from '../session';
import { SpeedTimer } from '../timing';
import { InferenceError, ModelLoadError } from '../exceptions';

import { type ImageInput, loadImageSource } from '../image';
import { detectionNumClasses, resolveInputSize } from '../graph';
import { modelNames } from '../metadata';
import { type LabelSpec, defaultLabels, resolveLabels } from '../labels';
import { decodeYolo } from '../detection';
import { asFloat32Array } from '../dtypes';
import { letterboxToTensorData, zeroTensorData } from '../preprocess';
import { Boxes, DetectionResults } from '../results';
import { TensorBufferPool, VisionTask, cropToBox, memoize, requireDetections } from './base';
import type { BoundingBox } from '../boundingBox';
import type { DetectionResult, RGBImage } from '../types';

/**
 * Decoder family for the model's detection head.
 *
 * - `"yolo"`: anchor-free YOLO head with output shape `[1, 4 + nc, N]` —
 *   covers YOLOv8, v9, v10, v11, v12, v26 detect exports.
 *
 * The SDK does **not** auto-detect the head from the model — the caller is
 * responsible for picking a head that matches their export. Future families
 * (v5/v6/v7 with `[1, N, 5+nc]`) will be added as new literal members.
 */
export type DetectorHead = 'yolo';

export interface DetectorOptions extends OrtSessionOptions {
  /**
   * Decoder family for the detection head. Default `"yolo"` covers
   * YOLOv8/v9/v10/v11/v12/v26.
   */
  readonly head?: DetectorHead;
  /**
   * Class label spec — see {@link resolveLabels}. Default: the names the
   * export baked into the model metadata; without them, the COCO preset when
   * the model has 80 classes (or the output shape does not say), else
   * generated `class_<id>` names.
   */
  readonly labels?: LabelSpec;
  /** Number of classes — used to validate the supplied labels. */
  readonly numClasses?: number;
  /**
   * Model input `[width, height]` in pixels for letterboxing.
   *
   * Only used when the model's graph leaves its spatial axes dynamic: a graph
   * that declares a static size always wins, since that is the only shape ONNX
   * Runtime will accept. Defaults to `[640, 640]`.
   */
  readonly inputSize?: readonly [number, number];
  /** Default minimum class score to keep a candidate. */
  readonly confThreshold?: number;
  /** Default IoU threshold for non-maximum suppression. */
  readonly iouThreshold?: number;
  /** Maximum number of detections per image. */
  readonly maxDetections?: number;
  /**
   * If `true`, a run that finds nothing throws {@link NoDetectionsError}
   * instead of returning an empty envelope. Default `false`, because looking
   * and finding nothing is a successful inference. Turn it on when an empty
   * result means the surrounding pipeline should stop rather than carry on with
   * zero rows. Can be overridden per `predict` call.
   */
  readonly raiseOnEmpty?: boolean;
}

export interface DetectorPredictOptions {
  /** Override the default confidence threshold. */
  readonly confThreshold?: number;
  /** Override the default IoU threshold. */
  readonly iouThreshold?: number;
  /**
   * If set, keep only detections whose `classId` is in this list.
   * Mirrors Ultralytics' `model.predict(img, classes=[0, 16])`.
   */
  readonly classes?: readonly number[];
  /** Override the constructor's `raiseOnEmpty` setting for this call. */
  readonly raiseOnEmpty?: boolean;
}

/**
 * Object detector for anchor-free YOLO ONNX models (v8/v9/v10/v11/v12).
 *
 * `predict()` returns `Promise<DetectionResults[]>` (length 1 for a single
 * image), mirroring Ultralytics' `YOLO("img.jpg")`. Iterate the envelope for
 * per-instance dataclasses, or use the bulk `boxes` view (`.xyxy`, `.xywh`,
 * `.xyxyn`, `.xywhn`, `.cls`, `.conf`).
 *
 * On React Native `predict()` takes pixels ({@link ImageInput}), not a URI,
 * and the model is a URL, a local path or bytes — see {@link ModelSource}.
 * Needs `onnxruntime-react-native` and a development build.
 *
 * @example
 * ```typescript
 * const det = await Detector.create(asset.localUri);
 * const results = await det.predict({ data: rgba, width, height });
 * const r = results[0];
 * console.log(r.boxes.xyxy, r.boxes.cls, r.boxes.conf, r.names);
 * for (const d of r) {
 *   console.log(d.cls, d.conf, d.box.xyxy);
 * }
 * ```
 */
export class Detector extends VisionTask {
  private constructor(
    session: OrtSession,
    private readonly _head: DetectorHead,
    private readonly _labels: readonly string[],
    private readonly _names: Readonly<Record<number, string>>,
    private readonly _inputSize: readonly [number, number],
    private readonly _confThreshold: number,
    private readonly _iouThreshold: number,
    private readonly _maxDetections: number,
    private readonly _raiseOnEmpty: boolean,
  ) {
    super(session);
  }

  private readonly _buffers = new TensorBufferPool();

  /**
   * Run the model once on a zero-filled tensor, paying one-time costs up front.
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
   * Load the model and resolve labels.
   *
   * @param model The model source — an `http(s)` URL (downloaded), a local
   *   file path, or the bytes; see {@link ModelSource}.
   * @param options Labels, thresholds, input size and session options.
   * @throws {ModelLoadError} When `head` is not supported, the model cannot
   *   be loaded, or `onnxruntime-react-native` is missing.
   */
  static async create(model: ModelSource, options: DetectorOptions = {}): Promise<Detector> {
    const head: DetectorHead = options.head ?? 'yolo';
    if (head !== 'yolo') {
      throw new ModelLoadError(`Unsupported detector head '${head}'. Supported: 'yolo'.`);
    }
    const session = await OrtSession.create(model, options);
    const numClasses = options.numClasses ?? detectionNumClasses(session.outputShape) ?? undefined;
    const labels = resolveLabels(
      options.labels ?? modelNames(session.metadata) ?? defaultLabels(numClasses),
      { numClasses },
    );
    const names: Record<number, string> = {};
    for (let i = 0; i < labels.length; i++) {
      names[i] = labels[i] as string;
    }
    return new Detector(
      session,
      head,
      labels,
      names,
      resolveInputSize({
        graphShape: session.inputShape,
        requested: options.inputSize,
        fallback: [640, 640],
      }),
      options.confThreshold ?? 0.25,
      options.iouThreshold ?? 0.45,
      options.maxDetections ?? 300,
      options.raiseOnEmpty ?? false,
    );
  }

  /** The decoder family used to interpret the model's output. */
  get head(): DetectorHead {
    return this._head;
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

  /** Number of classes the model predicts. */
  get numClasses(): number {
    return this._labels.length;
  }

  /**
   * Alias for {@link predict} — call the detector like a torch `nn.Module`.
   *
   * Use as `det.call(img)` since JavaScript class instances are not callable;
   * for direct invocation, prefer `det.predict(img)`. The full
   * {@link DetectorPredictOptions} (including `classes`) is supported.
   */
  async call(image: ImageInput, options: DetectorPredictOptions = {}): Promise<DetectionResults[]> {
    return this.predict(image, options);
  }

  /**
   * Run detection on a single image.
   *
   * The returned envelope carries a {@link Speed} breakdown in `speed`,
   * mirroring Ultralytics' `results[0].speed`.
   *
   * @throws {InferenceError} When the run fails or the graph has no readable output.
   */
  async predict(
    image: ImageInput,
    options: DetectorPredictOptions = {},
  ): Promise<DetectionResults[]> {
    const timer = new SpeedTimer();
    const path: string | null = null;
    const { image: original, owned } = loadImageSource(image);
    timer.stage('load');
    const { tensor, scale, padLeft, padTop, data } = this._preprocess(original);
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
      throw new InferenceError('Detector model has no outputs.');
    }
    const raw = outputs[firstOutputName];
    if (raw === undefined) {
      throw new InferenceError(`Detector model output ${firstOutputName} missing from run() result.`);
    }

    const threshold = options.confThreshold ?? this._confThreshold;
    const decodedAll = decodeYolo(asFloat32Array(raw.data), raw.dims, {
      originalWidth: original.width,
      originalHeight: original.height,
      padLeft,
      padTop,
      scale,
      confThreshold: threshold,
      iouThreshold: options.iouThreshold ?? this._iouThreshold,
      maxDetections: this._maxDetections,
    });

    const decoded =
      options.classes !== undefined
        ? (() => {
            const allowed = new Set(options.classes);
            return decodedAll.filter((d) => allowed.has(d.classId));
          })()
        : decodedAll;

    requireDetections(decoded.length, {
      raiseOnEmpty: options.raiseOnEmpty ?? this._raiseOnEmpty,
      confThreshold: threshold,
      classes: options.classes,
      path,
    });

    const detections = decoded.map((d) =>
      this._buildResult(original, d.bbox, d.classId, d.confidence, owned),
    );

    const orig: readonly [number, number] = [original.height, original.width];
    const boxes = this._buildBoxes(detections, orig);
    timer.stage('postprocess');
    return [
      new DetectionResults(boxes, detections, this._names, original, orig, path, timer.speed()),
    ];
  }

  /**
   * Letterbox and pack the image into the tensor the model expects.
   *
   * Fuses the resize, the padding and the HWC-to-CHW float conversion into one
   * pass, filling a buffer kept from the previous run when one is free. The
   * buffer goes back to the pool only after the run resolves.
   *
   * @param image The decoded input.
   * @returns The tensor, the buffer behind it, and the letterbox geometry.
   */
  private _preprocess(image: RGBImage): {
    tensor: OrtTensor;
    data: Float32Array;
    scale: number;
    padLeft: number;
    padTop: number;
  } {
    const [tw, th] = this._inputSize;
    const fused = letterboxToTensorData(image, tw, th, undefined, this._buffers.take());
    return {
      tensor: this._session.tensor(fused.data, [1, 3, th, tw]),
      data: fused.data,
      scale: fused.scale,
      padLeft: fused.padLeft,
      padTop: fused.padTop,
    };
  }

  /**
   * Assemble one detection.
   *
   * `croppedImage` is built on first read when the SDK owns the frame's pixels
   * — see {@link memoize} for why. A frame the caller handed over as an
   * `RGBImage` is cropped up front instead: its buffer is theirs, and a video
   * loop refilling it would otherwise hand a late reader the wrong frame.
   *
   * @param original The decoded input.
   * @param bbox Box in original-image coordinates.
   * @param classId Predicted class.
   * @param confidence Detection score.
   * @param lazy Whether `croppedImage` may be deferred.
   */
  private _buildResult(
    original: RGBImage,
    bbox: BoundingBox,
    classId: number,
    confidence: number,
    lazy: boolean,
  ): DetectionResult {
    const className = this._names[classId] ?? `class_${classId}`;
    const fields = {
      classId,
      className,
      confidence,
      bbox,
      cls: classId,
      name: className,
      conf: confidence,
      box: bbox,
    };
    if (!lazy) return { ...fields, croppedImage: cropToBox(original, bbox) };
    const cropped = memoize(() => cropToBox(original, bbox));
    return {
      ...fields,
      get croppedImage(): RGBImage {
        return cropped();
      },
    };
  }

  private _buildBoxes(
    detections: readonly DetectionResult[],
    origShape: readonly [number, number],
  ): Boxes {
    const n = detections.length;
    const xyxy = new Float32Array(n * 4);
    const cls = new Int32Array(n);
    const conf = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const d = detections[i] as DetectionResult;
      xyxy[i * 4] = d.bbox.x1;
      xyxy[i * 4 + 1] = d.bbox.y1;
      xyxy[i * 4 + 2] = d.bbox.x2;
      xyxy[i * 4 + 3] = d.bbox.y2;
      cls[i] = d.classId;
      conf[i] = d.confidence;
    }
    return new Boxes(xyxy, cls, conf, origShape);
  }
}
