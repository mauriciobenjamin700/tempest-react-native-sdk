import { useCallback, useEffect, useRef, useState } from 'react';

import { compressToTarget, type CompressedImage } from '../../services/imaging/compress';
import { resizeImage } from '../../services/imaging/transform';
import {
  type CompressOptions,
  type ImageSource,
  type ProcessedImage,
  type ResizeOptions,
} from '../../services/imaging/types';

/** What {@link useImagePreview} returns. */
export interface UseImagePreviewResult {
  /** A URI an `<Image>` can show, or `null`. */
  readonly url: string | null;
}

/**
 * Parity shim of the web SDK's `useImagePreview`. On the web SDK it turns a
 * `Blob` into an object URL and revokes it; on native every image already is a
 * URI, so this returns it as is.
 *
 * @param source - The image URI, or `null`.
 * @returns `{ url }`.
 */
export function useImagePreview(source: ImageSource | null | undefined): UseImagePreviewResult {
  return { url: source ?? null };
}

/** Lifecycle of a processing call. */
export type ImageProcessingStatus = 'idle' | 'working' | 'done' | 'error';

/** What {@link useImageProcessing} returns. */
export interface UseImageProcessingResult {
  readonly resize: (source: ImageSource, options?: ResizeOptions) => Promise<ProcessedImage>;
  readonly compress: (source: ImageSource, options: CompressOptions) => Promise<CompressedImage>;
  readonly result: ProcessedImage | null;
  readonly status: ImageProcessingStatus;
  readonly error: Error | null;
  readonly isWorking: boolean;
}

/**
 * Run image operations with status tracking, safe against unmount — same API
 * as the web SDK. The returned promises still reject on failure.
 *
 * @returns The operations plus their state.
 */
export function useImageProcessing(): UseImageProcessingResult {
  const [result, setResult] = useState<ProcessedImage | null>(null);
  const [status, setStatus] = useState<ImageProcessingStatus>('idle');
  const [error, setError] = useState<Error | null>(null);
  const mounted = useRef<boolean>(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = useCallback(async <T extends ProcessedImage>(work: () => Promise<T>): Promise<T> => {
    if (mounted.current) {
      setStatus('working');
      setError(null);
    }
    try {
      const produced = await work();
      if (mounted.current) {
        setResult(produced);
        setStatus('done');
      }
      return produced;
    } catch (caught) {
      const failure = caught instanceof Error ? caught : new Error(String(caught));
      if (mounted.current) {
        setError(failure);
        setStatus('error');
      }
      throw failure;
    }
  }, []);

  const resize = useCallback(
    (source: ImageSource, options: ResizeOptions = {}) => run(() => resizeImage(source, options)),
    [run]
  );
  const compress = useCallback(
    (source: ImageSource, options: CompressOptions) => run(() => compressToTarget(source, options)),
    [run]
  );

  return { resize, compress, result, status, error, isWorking: status === 'working' };
}
