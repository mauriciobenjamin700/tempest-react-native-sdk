import {
  defaultOperator,
  type Filter,
  type FilterField,
  isMulti,
  isValueless,
} from './filterModel';

/** The filter being built in the editor, before it is applied. */
export type FilterDraft = {
  field: string;
  operator: Filter['operator'];
  value: string;
  to: string;
};

/**
 * A fresh draft for a field, with its default operator and no value.
 *
 * @param field - The field to filter by.
 * @returns The draft.
 */
export function draftFor(field: FilterField): FilterDraft {
  return { field: field.name, operator: defaultOperator(field), value: '', to: '' };
}

/**
 * Turns a draft into a filter: no value for `empty`/`notEmpty`, a pair for
 * `between`, a comma-separated list for `in`.
 *
 * @param draft - The editor state.
 * @returns The filter it describes.
 */
export function toFilter(draft: FilterDraft): Filter {
  if (isValueless(draft.operator)) {
    return { field: draft.field, operator: draft.operator };
  }
  if (draft.operator === 'between') {
    return { field: draft.field, operator: draft.operator, value: [draft.value, draft.to] };
  }
  if (isMulti(draft.operator)) {
    return {
      field: draft.field,
      operator: draft.operator,
      value: draft.value
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean),
    };
  }
  return { field: draft.field, operator: draft.operator, value: draft.value };
}
