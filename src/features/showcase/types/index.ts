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
  | 'modal-sheet'
  | 'camera'
  | 'masks'
  | 'feedback-display';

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
