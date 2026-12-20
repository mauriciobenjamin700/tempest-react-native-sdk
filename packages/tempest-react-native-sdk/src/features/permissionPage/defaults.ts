import type { PermissionKind } from './types';

export const DEFAULT_PERMISSION_COPY: Record<
  PermissionKind,
  { title: string; rationale: string; deniedRationale: string }
> = {
  camera: {
    title: 'Acesso à câmera',
    rationale: 'Precisamos da câmera para capturar fotos e escanear códigos.',
    deniedRationale:
      'A permissão da câmera foi negada. Ative o acesso nas configurações do dispositivo.',
  },
  microphone: {
    title: 'Acesso ao microfone',
    rationale: 'Precisamos do microfone para gravar áudio e participar de chamadas.',
    deniedRationale:
      'A permissão do microfone foi negada. Ative o acesso nas configurações do dispositivo.',
  },
  location: {
    title: 'Acesso à localização',
    rationale: 'Precisamos da localização para mostrar mapas e informações próximas.',
    deniedRationale:
      'A permissão de localização foi negada. Ative o acesso nas configurações do dispositivo.',
  },
  notifications: {
    title: 'Ativar notificações',
    rationale: 'Precisamos enviar notificações para avisar sobre atualizações importantes.',
    deniedRationale:
      'As notificações foram bloqueadas. Ative o acesso nas configurações do dispositivo.',
  },
};
