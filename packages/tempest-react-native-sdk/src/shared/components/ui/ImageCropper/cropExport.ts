import type { SaveFormat } from 'expo-image-manipulator';

import {
  computeCropRect,
  type CropOffset,
  cropOutputSize,
  type CropSize,
} from '../../../../services/media/cropGeometry';
import { requireExpoImageManipulator } from '../../../../services/media/expoModules';

/** Result of `ImageCropperHandle.crop()`: the cropped file written by `expo-image-manipulator`. */
export type ImageCropResult = {
  uri: string;
  width: number;
  height: number;
};

const FORMAT_BY_TYPE: Record<string, SaveFormat> = {
  'image/png': 'png' as SaveFormat,
  'image/jpeg': 'jpeg' as SaveFormat,
  'image/jpg': 'jpeg' as SaveFormat,
  'image/webp': 'webp' as SaveFormat,
};

type ExportParams = {
  src: string;
  image: CropSize;
  frame: CropSize;
  zoom: number;
  offset: CropOffset;
  maxSize?: number;
  outputType: string;
  outputQuality: number;
};

/**
 * Crops the natural-size image to what the frame shows and writes it with
 * `expo-image-manipulator`. Never throws: resolves `null` when the image or
 * frame are not measured yet, or when the manipulator fails, so a submit
 * handler needs no try/catch (same contract as the web SDK).
 *
 * @param params - Source, sizes, zoom/offset and output options.
 * @returns The written file, or `null`.
 */
export async function exportCrop(params: ExportParams): Promise<ImageCropResult | null> {
  const rect = computeCropRect(params);
  if (rect.width <= 0 || rect.height <= 0) {
    return null;
  }
  const size = cropOutputSize(rect, params.maxSize);
  try {
    const context = requireExpoImageManipulator().ImageManipulator.manipulate(params.src);
    context
      .crop({
        originX: Math.round(rect.originX),
        originY: Math.round(rect.originY),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      })
      .resize(size);
    const rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({
      format: FORMAT_BY_TYPE[params.outputType.toLowerCase()] ?? ('png' as SaveFormat),
      compress: params.outputQuality,
    });
    return { uri: saved.uri, width: saved.width, height: saved.height };
  } catch {
    return null;
  }
}
