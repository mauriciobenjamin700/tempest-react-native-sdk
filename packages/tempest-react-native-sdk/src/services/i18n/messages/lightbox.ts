import type { MessageTable } from '../tempestLocale';

/** `Lightbox` defaults; its close button reads `tempest.common.close`. */
export const LIGHTBOX_MESSAGES = {
  'pt-BR': {
    'tempest.lightbox.previous': 'Imagem anterior',
    'tempest.lightbox.next': 'Próxima imagem',
  },
  en: {
    'tempest.lightbox.previous': 'Previous image',
    'tempest.lightbox.next': 'Next image',
  },
} as const satisfies MessageTable<string>;
