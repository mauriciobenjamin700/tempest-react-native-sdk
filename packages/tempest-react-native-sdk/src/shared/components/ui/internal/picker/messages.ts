/**
 * Default texts of the form pickers, the PT-BR strings of the web SDK
 * catalogs (`tempest.picker.*`, `tempest.chipInput.*`, `tempest.searchBar.*`).
 * They are not read from the `I18nProvider` catalog yet; every one of them can
 * be overridden by the matching prop.
 */
export const PICKER_MESSAGES = {
  placeholder: 'Selecione',
  empty: 'Nenhuma opção encontrada',
  search: 'Buscar...',
  chipInputPlaceholder: 'Adicionar e pressionar Enter…',
  searchBarPlaceholder: 'Buscar...',
  searchBarClear: 'Limpar busca',
  searchBarLabel: 'Buscar',
  sheetBackdrop: 'Fechar lista',
  sheetClose: 'Fechar',
} as const;

/**
 * Accessible name of a chip's remove button (`Remover {label}`).
 *
 * @param label - The chip text.
 * @returns The PT-BR label.
 */
export function removeChipLabel(label: string): string {
  return `Remover ${label}`;
}

/**
 * Accessible name of the search box inside a native picker sheet.
 *
 * @param label - The field label, when there is one.
 * @returns `Buscar em {label}`, or `Buscar opção`.
 */
export function sheetSearchLabel(label?: string): string {
  return label ? `Buscar em ${label}` : 'Buscar opção';
}
