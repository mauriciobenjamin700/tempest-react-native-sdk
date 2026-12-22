import type { MessageTable } from '../tempestLocale';

/** `AudioPlayer` defaults. */
export const AUDIO_PLAYER_MESSAGES = {
  'pt-BR': {
    'tempest.audioPlayer.play': 'Tocar',
    'tempest.audioPlayer.pause': 'Pausar',
    'tempest.audioPlayer.seek': 'Posição',
  },
  en: {
    'tempest.audioPlayer.play': 'Play',
    'tempest.audioPlayer.pause': 'Pause',
    'tempest.audioPlayer.seek': 'Seek',
  },
} as const satisfies MessageTable<string>;
