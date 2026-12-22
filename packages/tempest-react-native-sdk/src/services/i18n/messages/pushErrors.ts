import type { MessageTable } from '../tempestLocale';

/**
 * Messages of the push client errors, by their `code`
 * (`PushUnsupportedError`, `PushPermissionDeniedError`,
 * `PushTokenUnavailableError`, `PushUnsubscribeError`). The errors carry the pt-BR text; an app
 * shows `t(\`tempest.push.${error.code}\`)` instead.
 */
export const PUSH_ERROR_MESSAGES = {
  'pt-BR': {
    'tempest.push.unsupported': 'Push não suportado nesta plataforma.',
    'tempest.push.permissionDenied': 'Permissão de notificação negada pelo usuário.',
    'tempest.push.tokenUnavailable': 'Não foi possível obter o token de push neste aparelho.',
    'tempest.push.unsubscribeFailed': 'Falha ao remover a inscrição de push no backend.',
  },
  en: {
    'tempest.push.unsupported': 'Push is not supported on this platform.',
    'tempest.push.permissionDenied': 'The user denied the notification permission.',
    'tempest.push.tokenUnavailable': "Couldn't get a push token on this device.",
    'tempest.push.unsubscribeFailed': "Couldn't remove the push subscription from the backend.",
  },
} as const satisfies MessageTable<string>;
