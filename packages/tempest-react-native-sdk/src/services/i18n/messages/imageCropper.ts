import type { MessageTable } from '../tempestLocale';

/**
 * `ImageCropper` defaults. `zoomIn` / `zoomOut` name the native − / +
 * buttons; the web `zoom` and `hint` keys stay in the shared catalog.
 */
export const IMAGE_CROPPER_MESSAGES = {
  'pt-BR': {
    'tempest.imageCropper.label': 'Área de recorte',
    'tempest.imageCropper.reset': 'Centralizar',
    'tempest.imageCropper.zoomIn': 'Zoom +',
    'tempest.imageCropper.zoomOut': 'Zoom −',
  },
  en: {
    'tempest.imageCropper.label': 'Crop area',
    'tempest.imageCropper.reset': 'Center',
    'tempest.imageCropper.zoomIn': 'Zoom in',
    'tempest.imageCropper.zoomOut': 'Zoom out',
  },
} as const satisfies MessageTable<string>;
