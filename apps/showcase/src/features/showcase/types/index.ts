export type ShowcaseCategory =
  | 'Foundations'
  | 'UI Primitives'
  | 'Overlays & Media'
  | 'Utils';

export type ShowcaseSlug =
  | 'foundations'
  | 'button-badge'
  | 'form-controls'
  | 'cards-lists'
  | 'display'
  | 'data-display'
  | 'text-inputs'
  | 'bottom-sheet'
  | 'camera'
  | 'masks'
  | 'feedback-display'
  | 'choice-controls'
  | 'layout-display'
  | 'icons'
  | 'pix-checkout'
  | 'audio'
  | 'forms'
  | 'hooks'
  | 'chat'
  | 'ai-chat'
  | 'auth-flow'
  | 'error-boundary'
  | 'media-capture'
  | 'files-share'
  | 'charts'
  | 'content-display'
  | 'planning'
  | 'data-lists'
  | 'tree-transfer'
  | 'filters'
  | 'navigation-steps'
  | 'date-pickers'
  | 'navigation-shell'
  | 'layout-helpers'
  | 'overlay-popovers'
  | 'overlay-status'
  | 'overlay-dialogs'
  | 'toast-notifications'
  | 'form-selects'
  | 'sliders'
  | 'android-platform'
  | 'ios-native'
  | 'screens-pages'
  | 'permission-prompt'
  | 'runtime-check'
  | 'live-route-map'
  | 'log-overlay';

export type ShowcaseItem = {
  slug: ShowcaseSlug;
  name: string;
  category: ShowcaseCategory;
  description: string;
  importPath: string;
  snippet: string;
  tags: string[];
};

export const SHOWCASE_CATEGORIES: readonly ShowcaseCategory[] = [
  'Foundations',
  'UI Primitives',
  'Overlays & Media',
  'Utils',
] as const;
