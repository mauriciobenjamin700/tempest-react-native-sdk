import type { MessageTable } from '../tempestLocale';

/**
 * `FileUpload` defaults. `title` is native: the zone opens the document
 * picker on press, so it does not reuse the web drag-and-drop
 * `tempest.upload.prompt`.
 */
export const UPLOAD_MESSAGES = {
  'pt-BR': {
    'tempest.upload.title': 'Toque para selecionar arquivos',
    'tempest.upload.remove': 'Remover {name}',
  },
  en: {
    'tempest.upload.title': 'Tap to select files',
    'tempest.upload.remove': 'Remove {name}',
  },
} as const satisfies MessageTable<string>;
