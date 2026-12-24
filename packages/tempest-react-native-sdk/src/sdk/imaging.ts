/**
 * `tempest-react-native-sdk/imaging` entry.
 */
export {
  base64ByteLength,
  bestSupportedType,
  DEFAULT_QUALITY,
  DEFAULT_TYPE,
  encodeImage,
  supportsImageType,
} from '../services/imaging/engine';
export {
  compressToTarget,
  createThumbnails,
  DEFAULT_COMPRESS_STEPS,
  DEFAULT_MAX_QUALITY,
  DEFAULT_MIN_QUALITY,
  type CompressedImage,
  type Thumbnail,
  type ThumbnailSpec,
} from '../services/imaging/compress';
export { measurePhotoLuminance } from '../services/imaging/photoLuminance';
export {
  cropImage,
  DEFAULT_BACKGROUND,
  flipImage,
  layoutResize,
  readImageInfo,
  resizeImage,
  rotateImage,
} from '../services/imaging/transform';
export {
  ImageDecodeError,
  ImageEncodeError,
  ImagingError,
  ImagingUnavailableError,
  UnsupportedImageTypeError,
} from '../services/imaging/exceptions';
export {
  type CompressOptions,
  type CropRect,
  type EncodeOptions,
  type ImageInfo,
  type ImageSource,
  type ImageType,
  type ProcessedImage,
  type ResizeFit,
  type ResizeOptions,
} from '../services/imaging/types';

export {
  useImagePreview,
  useImageProcessing,
  type ImageProcessingStatus,
  type UseImagePreviewResult,
  type UseImageProcessingResult,
} from '../shared/hooks/useImageProcessing';
