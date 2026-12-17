/** One item of a {@link Lightbox} gallery. Same shape as the web SDK. */
export type LightboxItem = {
  /** Full-size image URL. */
  src: string;
  /** Alt text. Required: a gallery of unlabeled images is unusable with a screen reader. */
  alt: string;
  /** Caption rendered under the image. */
  caption?: string;
  /** Thumbnail URL for the strip. Falls back to `src`. */
  thumbnail?: string;
};
