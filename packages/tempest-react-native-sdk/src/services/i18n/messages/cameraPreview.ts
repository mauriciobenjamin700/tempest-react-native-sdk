import type { MessageTable } from '../tempestLocale';

/** `CameraPreview` defaults: the states shown in place of the live camera. */
export const CAMERA_PREVIEW_MESSAGES = {
  'pt-BR': {
    'tempest.cameraPreview.unavailableTitle': 'Câmera indisponível',
    'tempest.cameraPreview.unavailableDescription':
      'A pré-visualização da câmera não está disponível neste dispositivo ou ambiente.',
    'tempest.cameraPreview.blockedTitle': 'Acesso à câmera bloqueado',
    'tempest.cameraPreview.blockedDescription':
      'Habilite a permissão da câmera nas configurações do dispositivo para continuar.',
    'tempest.cameraPreview.openSettings': 'Abrir Configurações',
    'tempest.cameraPreview.permissionTitle': 'Permissão de câmera necessária',
    'tempest.cameraPreview.permissionDescription': 'Permita o acesso à câmera para exibir a pré-visualização ao vivo.',
    'tempest.cameraPreview.allow': 'Permitir câmera',
    'tempest.cameraPreview.checking': 'Verificando câmera...',
    'tempest.cameraPreview.paused': 'Câmera pausada',
  },
  en: {
    'tempest.cameraPreview.unavailableTitle': 'Camera unavailable',
    'tempest.cameraPreview.unavailableDescription': 'The camera preview is not available on this device or environment.',
    'tempest.cameraPreview.blockedTitle': 'Camera access blocked',
    'tempest.cameraPreview.blockedDescription': 'Turn on the camera permission in the device settings to continue.',
    'tempest.cameraPreview.openSettings': 'Open Settings',
    'tempest.cameraPreview.permissionTitle': 'Camera permission needed',
    'tempest.cameraPreview.permissionDescription': 'Allow camera access to show the live preview.',
    'tempest.cameraPreview.allow': 'Allow camera',
    'tempest.cameraPreview.checking': 'Checking the camera...',
    'tempest.cameraPreview.paused': 'Camera paused',
  },
} as const satisfies MessageTable<string>;
