import { useCallback, useEffect, useRef, useState } from 'react';

import {
  isShareSupported,
  share as systemShare,
  writeToClipboard,
  type ShareResult,
} from '../../services/share/share';

/** How a {@link UseShareResult.share} call ended. */
export type ShareOutcome = 'shared' | 'cancelled' | 'unsupported' | 'failed';

/** What to share through {@link UseShareResult.share}. */
export interface ShareContent {
  /** Title of the share sheet. */
  title?: string;
  /** Message text. */
  text?: string;
  /** Link to share. */
  url?: string;
  /**
   * Accepted for parity. Native divergence: a remote preview image cannot be
   * attached next to text on Android/iOS without a file-system dependency, so
   * the content is shared without it (the same fallback the web SDK applies
   * when a download fails).
   */
  imageUrl?: string;
  /** Accepted for parity; unused (see `imageUrl`). */
  imageFileName?: string;
}

/** Options of {@link useShare}. */
export interface UseShareOptions {
  /** Accepted for parity; there is no image download to time out. */
  imageTimeoutMs?: number;
  /** Called with the error of every `"failed"` share. */
  onError?: (error: unknown) => void;
}

/** What {@link useShare} returns. */
export interface UseShareResult {
  /** Whether the system share sheet exists (always on Android/iOS). */
  canShare: boolean;
  /** Whether an image travels with the share — `false` (see `ShareContent.imageUrl`). */
  canShareFiles: boolean;
  /** Open the system share sheet. Never rejects. */
  share: (content: ShareContent) => Promise<ShareOutcome>;
  /** Copy `url` with `expo-clipboard`; resolves `false` when refused. */
  copyLink: (url: string) => Promise<boolean>;
  /** No-op on native, kept for parity. */
  prefetchImage: (imageUrl: string) => void;
}

function outcomeOf(result: ShareResult): ShareOutcome {
  if (result.shared) return 'shared';
  if (result.cancelled) return 'cancelled';
  if (result.unsupported) return 'unsupported';
  return 'failed';
}

/**
 * Share a link through the system share sheet, and copy it as the fallback.
 * Same API as the web SDK's `useShare`; `cancelled` is not an error, and
 * `share` never rejects. Files are shared with `share({ files })` from the
 * share module instead.
 *
 * @param options - `onError` for telemetry.
 * @returns Capabilities, `share`, `copyLink` and `prefetchImage`.
 */
export function useShare(options: UseShareOptions = {}): UseShareResult {
  const optionsRef = useRef<UseShareOptions>(options);
  useEffect(() => {
    optionsRef.current = options;
  });
  const [canShare] = useState<boolean>(() => isShareSupported());

  const share = useCallback(async (content: ShareContent): Promise<ShareOutcome> => {
    if (!isShareSupported()) return 'unsupported';
    const result = await systemShare({ title: content.title, text: content.text, url: content.url });
    const outcome = outcomeOf(result);
    if (outcome === 'failed') optionsRef.current.onError?.(result.error);
    return outcome;
  }, []);

  const prefetchImage = useCallback((): void => undefined, []);

  return { canShare, canShareFiles: false, share, copyLink: writeToClipboard, prefetchImage };
}
