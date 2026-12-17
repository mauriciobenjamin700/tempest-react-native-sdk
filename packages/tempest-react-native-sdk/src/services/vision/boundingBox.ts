/**
 * Axis-aligned bounding box in absolute pixel coordinates (xyxy format).
 * Ported unchanged from `tempest-react-sdk/vision`.
 *
 * Coordinates refer to the original input image (before any internal resize),
 * so callers can map detections back onto their source image without any
 * additional bookkeeping.
 */
export class BoundingBox {
  constructor(
    public readonly x1: number,
    public readonly y1: number,
    public readonly x2: number,
    public readonly y2: number,
  ) {}

  /** Box width in pixels (clamped to non-negative). */
  get width(): number {
    return Math.max(0, this.x2 - this.x1);
  }

  /** Box height in pixels (clamped to non-negative). */
  get height(): number {
    return Math.max(0, this.y2 - this.y1);
  }

  /** Box area in pixels squared. */
  get area(): number {
    return this.width * this.height;
  }

  /** The box as `[x1, y1, x2, y2]` in absolute pixels (Ultralytics-style). */
  get xyxy(): readonly [number, number, number, number] {
    return [this.x1, this.y1, this.x2, this.y2];
  }

  /**
   * The box as `[cx, cy, w, h]` with `(cx, cy)` at the center.
   *
   * Matches Ultralytics' `boxes.xywh` and YOLO's native head format. For the
   * top-left `[x, y, w, h]` convention, use {@link asXywh}.
   */
  get xywh(): readonly [number, number, number, number] {
    return [(this.x1 + this.x2) / 2, (this.y1 + this.y2) / 2, this.width, this.height];
  }

  /**
   * The box as `[x1, y1, x2, y2]` normalized to `[0, 1]`.
   *
   * @param origShape `[height, width]` of the source image, in pixels.
   */
  xyxyn(origShape: readonly [number, number]): readonly [number, number, number, number] {
    const [h, w] = origShape;
    if (w <= 0 || h <= 0) return [0, 0, 0, 0];
    return [this.x1 / w, this.y1 / h, this.x2 / w, this.y2 / h];
  }

  /**
   * The box as `[cx, cy, w, h]` normalized to `[0, 1]`.
   *
   * @param origShape `[height, width]` of the source image, in pixels.
   */
  xywhn(origShape: readonly [number, number]): readonly [number, number, number, number] {
    const [h, w] = origShape;
    if (w <= 0 || h <= 0) return [0, 0, 0, 0];
    const [cx, cy, bw, bh] = this.xywh;
    return [cx / w, cy / h, bw / w, bh / h];
  }

  /** Returns `[x1, y1, x2, y2]`. */
  asXyxy(): readonly [number, number, number, number] {
    return [this.x1, this.y1, this.x2, this.y2];
  }

  /**
   * Returns `[x, y, width, height]` with `(x, y)` at the **top-left**.
   *
   * Note: this is the top-left convention. Ultralytics' `xywh` getter uses
   * **center** coordinates — for that, read {@link xywh}.
   */
  asXywh(): readonly [number, number, number, number] {
    return [this.x1, this.y1, this.width, this.height];
  }

  /** Returns `[x1, y1, x2, y2]` truncated to integers, useful for slicing arrays. */
  asIntXyxy(): readonly [number, number, number, number] {
    return [Math.trunc(this.x1), Math.trunc(this.y1), Math.trunc(this.x2), Math.trunc(this.y2)];
  }
}
