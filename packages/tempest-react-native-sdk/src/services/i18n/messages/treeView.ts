import type { MessageTable } from '../tempestLocale';

/** `TreeView` row actions read by VoiceOver/TalkBack. Native addition: the web SDK has no such key. */
export const TREE_VIEW_MESSAGES = {
  'pt-BR': {
    'tempest.treeView.expand': 'Expandir',
    'tempest.treeView.collapse': 'Recolher',
  },
  en: {
    'tempest.treeView.expand': 'Expand',
    'tempest.treeView.collapse': 'Collapse',
  },
} as const satisfies MessageTable<string>;
