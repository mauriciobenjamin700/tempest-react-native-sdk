/**
 * An image to process. Native divergence: the web SDK accepts blobs, bitmaps,
 * canvases and elements; here a source is a URI `expo-image-manipulator` can
 * load — a local `file://` URI (camera, picker), a `data:` URI, or on web a
 * URL — which is also what every result carries in `uri`.
 */
export type ImageSource = string;

/** Encodable formats. `image/avif` is accepted for parity but not encodable on native. */
export type ImageType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/avif';

/**
 * How a resize fits the box: `pad` falls back to `contain` off web (no
 * letterbox fill; `expo-image-manipulator` has no native `extent`), with a
 * one-time warning in development builds.
 */
export type ResizeFit = 'contain' | 'cover' | 'fill' | 'pad';

/** Dimensions, type and size of an image. */
export interface ImageInfo {
  readonly width: number;
  readonly height: number;
  readonly type: string;
  readonly bytes: number;
  readonly aspectRatio: number;
}

/** Output format and quality. */
export interface EncodeOptions {
  /** Default `image/jpeg`. */
  readonly type?: ImageType;
  /** `0`–`1`, ignored for PNG (lossless). Default `0.85`. */
  readonly quality?: number;
}

/** Target box and fit of {@link resizeImage}. */
export interface ResizeOptions extends EncodeOptions {
  readonly width?: number;
  readonly height?: number;
  /** Default `contain`. */
  readonly fit?: ResizeFit;
  /** Accepted for parity; only applies where the platform can pad (web). */
  readonly background?: string;
  /** Never upscale. Default `true`. */
  readonly withoutEnlargement?: boolean;
}

/** A crop rectangle in source pixels. */
export interface CropRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/**
 * The result of every operation. Native divergence: the web SDK returns a
 * `blob`; here the image is a file in the cache directory (`uri`), and
 * `base64` carries the same bytes for upload without a file-system module.
 */
export interface ProcessedImage {
  readonly uri: string;
  readonly base64: string;
  readonly width: number;
  readonly height: number;
  readonly type: string;
  readonly bytes: number;
}

/** Byte budget of {@link compressToTarget}. */
export interface CompressOptions extends ResizeOptions {
  readonly maxBytes: number;
  readonly minQuality?: number;
  readonly maxQuality?: number;
  readonly steps?: number;
}
