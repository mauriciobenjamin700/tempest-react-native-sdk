/**
 * Instance-segmentation task using YOLO seg ONNX models (v8-seg / v11-seg / ...).
 */

import type { OrtTensor } from '../../onnx/types';

import { type ModelSource, type OrtSessionOptions, OrtSession } from '../session';
import { SpeedTimer } from '../timing';
import { InferenceError, ModelLoadError } from '../exceptions';

import { type ImageInput, loadImageSource } from '../image';
import { resolveInputSize, segmentationNumClasses } from '../graph';
import { modelNames } from '../metadata';
import { type LabelSpec, defaultLabels, resolveLabels } from '../labels';
import { decodeYoloSeg } from '../segmentation';
import { asFloat32Array } from '../dtypes';
import { letterboxToTensorData, zeroTensorData } from '../preprocess';
import { Boxes, Masks, SegmentationResults } from '../results';
import { TensorBufferPool, VisionTask, memoize, requireDetections } from './base';
import type { BoundingBox } from '../boundingBox';
import { type SegmentationResult, Mask, RGBImage } from '../types';

/**
 * Decoder family for the segmentation head.
 *
 * - `"yolo-seg"`: YOLO instance-segmentation head with two outputs —
 *   `[1, 4 + nc + nm, N]` per-anchor predictions plus `[1, nm, mh, mw]`
 *   prototype masks. Covers YOLOv8-seg, v11-seg, v26-seg.
 *
 * The SDK does **not** auto-detect this — the caller is responsible for
 * picking a head that matches their export.
 */
export type SegmenterHead = 'yolo-seg';

export interface SegmenterOptions extends OrtSessionOptions {
  /**
   * Decoder family for the segmentation head. Default `"yolo-seg"` covers
   * YOLOv8-seg/v11-seg/v26-seg.
   */
  readonly head?: SegmenterHead;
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
  /** Maximum number of instances per image. */
  readonly maxDetections?: number;
  /**
   * If `true`, a run that finds nothing throws {@link NoDetectionsError}
   * instead of returning an empty envelope. Default `false`, because looking
   * and finding nothing is a successful inference. Turn it on when an empty
   * result means the surrounding pipeline should stop rather than carry on with
   * zero rows. Can be overridden per `predict` call.
   */
  readonly raiseOnEmpty?: boolean;
  /** Probability cutoff applied to soft masks. Defaults to `0.5`. */
  readonly maskThreshold?: number;
}

export interface SegmenterPredictOptions {
  readonly confThreshold?: number;
  readonly iouThreshold?: number;
  /**
   * If set, keep only instances whose `classId` is in this list.
   * Mirrors Ultralytics' `model.predict(img, classes=[0, 16])`.
   */
  readonly classes?: readonly number[];
  /** Override the constructor's `raiseOnEmpty` setting for this call. */
  readonly raiseOnEmpty?: boolean;
}

/**
 * Instance segmenter for YOLO seg ONNX models (v8-seg / v11-seg / ...).
 *
 * The model is expected to expose two outputs:
 *
 * 1. `output0`: `(1, 4 + numClasses + numMaskCoefs, numAnchors)` — per-anchor
 *    predictions (boxes, class scores, mask coefficients).
 * 2. `output1`: `(1, numMaskCoefs, maskH, maskW)` — prototype masks.
 *
 * `predict()` returns `Promise<SegmentationResults[]>` (length 1 for a
 * single image), mirroring Ultralytics' API. The envelope exposes:
 *
 * - `boxes`: bulk numpy view (`xyxy`, `xywh`, `xyxyn`, `xywhn`, `cls`, `conf`).
 * - `masks`: per-instance binary masks cropped to each box.
 * - per-instance {@link SegmentationResult} via iteration.
 *
 * On React Native `predict()` takes pixels ({@link ImageInput}), not a URI,
 * and the model is a URL, a local path or bytes — see {@link ModelSource}.
 * Needs `onnxruntime-react-native` and a development build.
 *
 * @example
 * ```typescript
 * const seg = await Segmenter.create(modelBytes);
 * const r = (await seg.predict(rgbImage))[0];
 * for (const inst of r) {
 *   console.log(inst.cls, inst.conf, inst.box.xyxy);
 * }
 * ```
 */
export class Segmenter extends VisionTask {
  private constructor(
    session: OrtSession,
    private readonly _head: SegmenterHead,
    private readonly _labels: readonly string[],
    private readonly _names: Readonly<Record<number, string>>,
    private readonly _inputSize: readonly [number, number],
    private readonly _confThreshold: number,
    private readonly _iouThreshold: number,
    private readonly _maxDetections: number,
    private readonly _maskThreshold: number,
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
  static async create(model: ModelSource, options: SegmenterOptions = {}): Promise<Segmenter> {
    const head: SegmenterHead = options.head ?? 'yolo-seg';
    if (head !== 'yolo-seg') {
      throw new ModelLoadError(`Unsupported segmenter head '${head}'. Supported: 'yolo-seg'.`);
    }
    const session = await OrtSession.create(model, options);
    const numClasses =
      options.numClasses ?? segmentationNumClasses(session.outputShapes) ?? undefined;
    const labels = resolveLabels(
      options.labels ?? modelNames(session.metadata) ?? defaultLabels(numClasses),
      { numClasses },
    );
    const names: Record<number, string> = {};
    for (let i = 0; i < labels.length; i++) {
      names[i] = labels[i] as string;
    }
    return new Segmenter(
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
      options.maskThreshold ?? 0.5,
      options.raiseOnEmpty ?? false,
    );
  }

  /** The decoder family used to interpret the model's output. */
  get head(): SegmenterHead {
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

  /** Alias for {@link predict} (parity with PyTorch `nn.Module.__call__`). */
  async call(
    image: ImageInput,
    options: SegmenterPredictOptions = {},
  ): Promise<SegmentationResults[]> {
    return this.predict(image, options);
  }

  /**
   * Run instance segmentation on a single image.
   *
   * @throws {InferenceError} When the run fails or the graph lacks the
   *   per-anchor and prototype outputs.
   */
  async predict(
    image: ImageInput,
    options: SegmenterPredictOptions = {},
  ): Promise<SegmentationResults[]> {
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

    const { perAnchor, prototypes } = this._splitOutputs(outputs);

    const threshold = options.confThreshold ?? this._confThreshold;
    const decodedAll = decodeYoloSeg(
      asFloat32Array(perAnchor.data),
      perAnchor.dims,
      asFloat32Array(prototypes.data),
      prototypes.dims,
      {
        numClasses: this._labels.length,
        inputWidth: this._inputSize[0],
        inputHeight: this._inputSize[1],
        originalWidth: original.width,
        originalHeight: original.height,
        padLeft,
        padTop,
        scale,
        confThreshold: threshold,
        iouThreshold: options.iouThreshold ?? this._iouThreshold,
        maxDetections: this._maxDetections,
        maskThreshold: this._maskThreshold,
      },
    );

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
      this._buildResult(original, d.bbox, d.classId, d.confidence, d.mask, owned),
    );

    const orig: readonly [number, number] = [original.height, original.width];
    const boxes = this._buildBoxes(detections, orig);
    const masks = this._buildMasks(detections, orig);
    timer.stage('postprocess');
    return [
      new SegmentationResults(
        boxes,
        masks,
        detections,
        this._names,
        original,
        orig,
        path,
        timer.speed(),
      ),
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

  private _splitOutputs(outputs: Record<string, OrtTensor>): {
    perAnchor: OrtTensor;
    prototypes: OrtTensor;
  } {
    let perAnchor: OrtTensor | undefined;
    let prototypes: OrtTensor | undefined;
    for (const name of this._session.outputNames) {
      const t = outputs[name];
      if (t === undefined) continue;
      if (t.dims.length === 3 && perAnchor === undefined) {
        perAnchor = t;
      } else if (t.dims.length === 4 && prototypes === undefined) {
        prototypes = t;
      }
    }
    if (perAnchor === undefined || prototypes === undefined) {
      const shapes = this._session.outputNames.map(
        (n) => `${n}: ${JSON.stringify(outputs[n]?.dims ?? [])}`,
      );
      throw new InferenceError(`Segmenter expected one 3-D and one 4-D output, got [${shapes.join(', ')}].`);
    }
    return { perAnchor, prototypes };
  }

  /**
   * Assemble one instance.
   *
   * The mask is trimmed to the part of the box inside the frame up front — it
   * is small and every caller reads it. `segmentedImage`, a masked copy of the
   * frame's pixels, is built on first read when the SDK owns those pixels and
   * up front otherwise, for the reason {@link Detector} gives for its crops.
   *
   * @param original The decoded input.
   * @param bbox Box in original-image coordinates.
   * @param classId Predicted class.
   * @param confidence Detection score.
   * @param mask Binary mask shaped to `bbox`.
   * @param lazy Whether `segmentedImage` may be deferred.
   */
  private _buildResult(
    original: RGBImage,
    bbox: BoundingBox,
    classId: number,
    confidence: number,
    mask: Mask,
    lazy: boolean,
  ): SegmentationResult {
    const [x1, y1, x2, y2] = bbox.asIntXyxy();
    const cx1 = Math.max(0, x1);
    const cy1 = Math.max(0, y1);
    const cx2 = Math.min(original.width, x2);
    const cy2 = Math.min(original.height, y2);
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

    if (!(cx2 > cx1 && cy2 > cy1 && mask.data.length > 0)) {
      return {
        ...fields,
        mask: new Mask(new Uint8Array(0), 0, 0),
        segmentedImage: new RGBImage(new Uint8Array(0), 0, 0),
      };
    }

    const mw = Math.min(mask.width, cx2 - cx1);
    const mh = Math.min(mask.height, cy2 - cy1);
    let finalMask = mask;
    if (mw !== mask.width || mh !== mask.height) {
      const trimmed = new Uint8Array(mw * mh);
      for (let row = 0; row < mh; row++) {
        trimmed.set(mask.data.subarray(row * mask.width, row * mask.width + mw), row * mw);
      }
      finalMask = new Mask(trimmed, mw, mh);
    }

    const build = (): RGBImage => {
      const segData = new Uint8Array(mw * mh * 3);
      for (let row = 0; row < mh; row++) {
        const srcRowOffset = ((cy1 + row) * original.width + cx1) * 3;
        const dstRowOffset = row * mw * 3;
        const maskRowOffset = row * mask.width;
        for (let col = 0; col < mw; col++) {
          if (mask.data[maskRowOffset + col] !== 0) {
            const src = srcRowOffset + col * 3;
            const dst = dstRowOffset + col * 3;
            segData[dst] = original.data[src] as number;
            segData[dst + 1] = original.data[src + 1] as number;
            segData[dst + 2] = original.data[src + 2] as number;
          }
        }
      }
      return new RGBImage(segData, mw, mh);
    };

    if (!lazy) return { ...fields, mask: finalMask, segmentedImage: build() };
    const segmented = memoize(build);
    return {
      ...fields,
      mask: finalMask,
      get segmentedImage(): RGBImage {
        return segmented();
      },
    };
  }

  private _buildBoxes(
    detections: readonly SegmentationResult[],
    origShape: readonly [number, number],
  ): Boxes {
    const n = detections.length;
    const xyxy = new Float32Array(n * 4);
    const cls = new Int32Array(n);
    const conf = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const d = detections[i] as SegmentationResult;
      xyxy[i * 4] = d.bbox.x1;
      xyxy[i * 4 + 1] = d.bbox.y1;
      xyxy[i * 4 + 2] = d.bbox.x2;
      xyxy[i * 4 + 3] = d.bbox.y2;
      cls[i] = d.classId;
      conf[i] = d.confidence;
    }
    return new Boxes(xyxy, cls, conf, origShape);
  }

  private _buildMasks(
    detections: readonly SegmentationResult[],
    origShape: readonly [number, number],
  ): Masks {
    const xyxy = new Float32Array(detections.length * 4);
    for (let i = 0; i < detections.length; i++) {
      const d = detections[i] as SegmentationResult;
      xyxy[i * 4] = d.bbox.x1;
      xyxy[i * 4 + 1] = d.bbox.y1;
      xyxy[i * 4 + 2] = d.bbox.x2;
      xyxy[i * 4 + 3] = d.bbox.y2;
    }
    return new Masks(
      detections.map((d) => d.mask),
      xyxy,
      origShape,
    );
  }
}
