import type { MessageTable } from '../tempestLocale';

/** `BarcodeScanner` defaults. `{value}` is the code read. */
export const BARCODE_SCANNER_MESSAGES = {
  'pt-BR': {
    'tempest.barcodeScanner.paused': 'Leitura pausada',
    'tempest.barcodeScanner.hint': 'Aponte a câmera para o código.',
    'tempest.barcodeScanner.found': 'Código lido: {value}',
    'tempest.barcodeScanner.torchOn': 'Desligar lanterna',
    'tempest.barcodeScanner.torchOff': 'Ligar lanterna',
  },
  en: {
    'tempest.barcodeScanner.paused': 'Scanning paused',
    'tempest.barcodeScanner.hint': 'Point the camera at the code.',
    'tempest.barcodeScanner.found': 'Code read: {value}',
    'tempest.barcodeScanner.torchOn': 'Turn torch off',
    'tempest.barcodeScanner.torchOff': 'Turn torch on',
  },
} as const satisfies MessageTable<string>;
