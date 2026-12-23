import type { MessageTable } from '../tempestLocale';

/**
 * `PermissionPage` and `PermissionPrompt` defaults: per-permission title,
 * rationale and the rationale once the system stops asking, plus the action
 * ("Permitir", "Agora não", "Abrir ajustes") and error texts.
 *
 * Divergence: the native kinds (`location`, not the web `geolocation`) and
 * the native denied copy, which points at the device settings rather than
 * the browser's site settings.
 */
export const PERMISSION_PAGE_MESSAGES = {
  'pt-BR': {
    'tempest.permission.camera.title': 'Acesso à câmera',
    'tempest.permission.camera.rationale': 'Precisamos da câmera para capturar fotos e escanear códigos.',
    'tempest.permission.camera.denied':
      'A permissão da câmera foi negada. Ative o acesso nas configurações do dispositivo.',
    'tempest.permission.microphone.title': 'Acesso ao microfone',
    'tempest.permission.microphone.rationale': 'Precisamos do microfone para gravar áudio e participar de chamadas.',
    'tempest.permission.microphone.denied':
      'A permissão do microfone foi negada. Ative o acesso nas configurações do dispositivo.',
    'tempest.permission.location.title': 'Acesso à localização',
    'tempest.permission.location.rationale': 'Precisamos da localização para mostrar mapas e informações próximas.',
    'tempest.permission.location.denied':
      'A permissão de localização foi negada. Ative o acesso nas configurações do dispositivo.',
    'tempest.permission.notifications.title': 'Ativar notificações',
    'tempest.permission.notifications.rationale':
      'Precisamos enviar notificações para avisar sobre atualizações importantes.',
    'tempest.permission.notifications.denied':
      'As notificações foram bloqueadas. Ative o acesso nas configurações do dispositivo.',
    'tempest.permission.mediaLibrary.title': 'Acesso às fotos',
    'tempest.permission.mediaLibrary.rationale': 'Precisamos das suas fotos para você escolher imagens da galeria.',
    'tempest.permission.mediaLibrary.denied':
      'O acesso às fotos foi negado. Ative o acesso nas configurações do dispositivo.',
    'tempest.permission.allow': 'Permitir',
    'tempest.permission.notNow': 'Agora não',
    'tempest.permission.settings': 'Abrir ajustes',
    'tempest.permission.retry': 'Tentar de novo',
    'tempest.permission.errorTitle': 'Não foi possível verificar a permissão',
    'tempest.permission.errorDescription': 'Ocorreu um erro ao consultar o acesso deste recurso. Tente novamente.',
  },
  en: {
    'tempest.permission.camera.title': 'Camera access',
    'tempest.permission.camera.rationale': 'We need the camera to take photos and scan codes.',
    'tempest.permission.camera.denied': 'Camera permission was denied. Turn on access in the device settings.',
    'tempest.permission.microphone.title': 'Microphone access',
    'tempest.permission.microphone.rationale': 'We need the microphone to record audio and join calls.',
    'tempest.permission.microphone.denied': 'Microphone permission was denied. Turn on access in the device settings.',
    'tempest.permission.location.title': 'Location access',
    'tempest.permission.location.rationale': 'We need your location to show maps and nearby information.',
    'tempest.permission.location.denied': 'Location permission was denied. Turn on access in the device settings.',
    'tempest.permission.notifications.title': 'Turn on notifications',
    'tempest.permission.notifications.rationale': 'We need to send notifications to tell you about important updates.',
    'tempest.permission.notifications.denied': 'Notifications are blocked. Turn on access in the device settings.',
    'tempest.permission.mediaLibrary.title': 'Photo access',
    'tempest.permission.mediaLibrary.rationale': 'We need your photos so you can pick images from your gallery.',
    'tempest.permission.mediaLibrary.denied': 'Photo access was denied. Turn on access in the device settings.',
    'tempest.permission.allow': 'Allow',
    'tempest.permission.notNow': 'Not now',
    'tempest.permission.settings': 'Open settings',
    'tempest.permission.retry': 'Try again',
    'tempest.permission.errorTitle': "Couldn't check the permission",
    'tempest.permission.errorDescription': 'Something went wrong while checking access to this feature. Please try again.',
  },
} as const satisfies MessageTable<string>;
