import type { MessageTable } from '../tempestLocale';

/** `AudioRecorder` defaults. */
export const AUDIO_RECORDER_MESSAGES = {
  'pt-BR': {
    'tempest.audioRecorder.record': 'Gravar',
    'tempest.audioRecorder.stop': 'Parar',
    'tempest.audioRecorder.pause': 'Pausar',
    'tempest.audioRecorder.resume': 'Continuar',
    'tempest.audioRecorder.retake': 'Gravar de novo',
    'tempest.audioRecorder.level': 'Nível do microfone',
    'tempest.audioRecorder.asking': 'Pedindo acesso ao microfone…',
    'tempest.audioRecorder.denied': 'Acesso ao microfone bloqueado. Libere nas configurações do aparelho.',
    'tempest.audioRecorder.idleHint': 'Toque em Gravar para começar.',
    'tempest.audioRecorder.recording': 'Gravando',
    'tempest.audioRecorder.paused': 'Pausado',
  },
  en: {
    'tempest.audioRecorder.record': 'Record',
    'tempest.audioRecorder.stop': 'Stop',
    'tempest.audioRecorder.pause': 'Pause',
    'tempest.audioRecorder.resume': 'Resume',
    'tempest.audioRecorder.retake': 'Record again',
    'tempest.audioRecorder.level': 'Microphone level',
    'tempest.audioRecorder.asking': 'Requesting microphone access…',
    'tempest.audioRecorder.denied': 'Microphone access blocked. Allow it in the device settings.',
    'tempest.audioRecorder.idleHint': 'Press Record to start.',
    'tempest.audioRecorder.recording': 'Recording',
    'tempest.audioRecorder.paused': 'Paused',
  },
} as const satisfies MessageTable<string>;
