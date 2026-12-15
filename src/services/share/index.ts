/**
 * Share module: system share sheet, expo-sharing and expo-clipboard.
 *
 * Not ported: `shareOrDownloadBlob`. It shares a `Blob` as a `File` and falls
 * back to a browser download; on Android/iOS the share sheet takes a local
 * file URI, and writing a `Blob` to disk needs expo-file-system, which is not a
 * dependency. Write the file yourself and call `share({ files: [{ uri }] })`.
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
