import type { MessageTable } from '../tempestLocale';

/** `PUSH_TO_TALK_KEYS` labels, by the `KeyboardEvent.code` with a lower-case first letter. */
export const PUSH_TO_TALK_MESSAGES = {
  'pt-BR': {
    'tempest.pushToTalk.space': 'Espaço',
    'tempest.pushToTalk.controlLeft': 'Ctrl esquerdo',
    'tempest.pushToTalk.altLeft': 'Alt esquerdo',
    'tempest.pushToTalk.shiftLeft': 'Shift esquerdo',
    'tempest.pushToTalk.backquote': 'Crase (`)',
  },
  en: {
    'tempest.pushToTalk.space': 'Space',
    'tempest.pushToTalk.controlLeft': 'Left Ctrl',
    'tempest.pushToTalk.altLeft': 'Left Alt',
    'tempest.pushToTalk.shiftLeft': 'Left Shift',
    'tempest.pushToTalk.backquote': 'Backquote (`)',
  },
} as const satisfies MessageTable<string>;
