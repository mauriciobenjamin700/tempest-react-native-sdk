import {
  createBufferSink,
  createLogBuffer,
  createLogger,
} from 'tempest-react-native-sdk/logger';

const SPACED_UNIT =
  'Resposta detalhada recebida com sucesso para diagnóstico do visualizador de logs em tela estreita. ';

export const LONG_SPACED_LOG = SPACED_UNIT.repeat(5) + 'Fim da mensagem longa com espaços.';

export const LONG_UNBROKEN_LOG = `token_${'a1b2c3d4e5f6g7h8i9j0'.repeat(24)}tail9999999999`;

export function createDemoLogger() {
  const buffer = createLogBuffer({ maxEntries: 200 });
  const root = createLogger({
    level: 'debug',
    sinks: [createBufferSink(buffer)],
    namespace: 'showcase',
  });
  return {
    buffer,
    http: root.child('http'),
    auth: root.child('auth'),
    sync: root.child('sync'),
  };
}
