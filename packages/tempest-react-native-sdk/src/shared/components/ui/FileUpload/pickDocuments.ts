import { acceptToMimeTypes } from '../../../../services/media/fileAccept';
import { requireExpoDocumentPicker } from '../../../../services/media/expoModules';

import type { FileUploadFile } from './files';

/**
 * Opens the system document picker filtered by an HTML-style `accept` list.
 * Rejections from `expo-document-picker` propagate to the caller.
 *
 * @param accept - HTML-style accept list.
 * @param multiple - Whether more than one file may be picked.
 * @returns The picked files, or `null` when the user cancelled.
 */
export async function pickDocuments(accept: string | undefined, multiple: boolean): Promise<FileUploadFile[] | null> {
  const result = await requireExpoDocumentPicker().getDocumentAsync({
    type: acceptToMimeTypes(accept),
    multiple,
    copyToCacheDirectory: true,
  });
  if (result.canceled) {
    return null;
  }
  return result.assets.map((asset) => ({
    uri: asset.uri,
    name: asset.name,
    size: asset.size,
    mimeType: asset.mimeType,
    ...(asset.file ? { file: asset.file } : {}),
  }));
}
