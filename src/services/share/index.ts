/**
 * Share module: system share sheet, expo-sharing and expo-clipboard.
 *
 * Not applicable on native: `shareOrDownloadBlob` / `ShareOrDownloadOptions`.
 * It shares an in-memory `Blob` as a `File` and falls back to a browser
 * download (`<a download>`); Android/iOS have no download fallback, and their
 * share sheet takes a local file URI, so the `Blob` would first have to be
 * written to disk, which needs expo-file-system — not a dependency. Write the
 * file yourself and call `share({ files: [{ uri }] })`. The web `useShare`
 * hook is ported in `@/shared/hooks`.
 *
 * @packageDocumentation
 */
export {
  isShareSupported,
  share,
  shareText,
  writeToClipboard,
  type ShareFile,
  type SharePayload,
  type ShareResult,
} from './share';
