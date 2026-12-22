import type { MessageTable } from '../tempestLocale';

/**
 * `CodeBlock` defaults: the accessible name of the code region. Native keys:
 * the web SDK `CodeBlock` keeps these strings in the component. The copy
 * button reads `tempest.copyButton.*`.
 */
export const CODE_BLOCK_MESSAGES = {
  'pt-BR': {
    'tempest.codeBlock.file': 'Código: {filename}',
    'tempest.codeBlock.block': 'Bloco de código',
    'tempest.codeBlock.blockIn': 'Bloco de código em {language}',
  },
  en: {
    'tempest.codeBlock.file': 'Code: {filename}',
    'tempest.codeBlock.block': 'Code block',
    'tempest.codeBlock.blockIn': '{language} code block',
  },
} as const satisfies MessageTable<string>;
