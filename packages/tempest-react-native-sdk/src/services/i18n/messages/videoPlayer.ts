import type { MessageTable } from '../tempestLocale';

/** `VideoPlayer` defaults. */
export const VIDEO_PLAYER_MESSAGES = {
  'pt-BR': {
    'tempest.videoPlayer.play': 'Tocar',
    'tempest.videoPlayer.pause': 'Pausar',
    'tempest.videoPlayer.seek': 'Posição',
    'tempest.videoPlayer.mute': 'Silenciar',
    'tempest.videoPlayer.unmute': 'Ativar som',
    'tempest.videoPlayer.rate': 'Velocidade',
    'tempest.videoPlayer.enterFullscreen': 'Tela cheia',
  },
  en: {
    'tempest.videoPlayer.play': 'Play',
    'tempest.videoPlayer.pause': 'Pause',
    'tempest.videoPlayer.seek': 'Seek',
    'tempest.videoPlayer.mute': 'Mute',
    'tempest.videoPlayer.unmute': 'Unmute',
    'tempest.videoPlayer.rate': 'Speed',
    'tempest.videoPlayer.enterFullscreen': 'Full screen',
  },
} as const satisfies MessageTable<string>;
