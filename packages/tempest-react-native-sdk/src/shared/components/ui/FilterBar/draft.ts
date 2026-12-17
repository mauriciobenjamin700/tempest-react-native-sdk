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

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Normalises a typed number: trims it and turns a decimal comma into a dot,
 * so the pt-BR "1,5" reaches `applyFilters` and the query encoders as "1.5"
 * instead of a value `Number()` reads as `NaN`. The web `<input type=number>`
 * does this for free; a native numeric keyboard does not.
 */
function normaliseNumber(text: string): string {
  return text.trim().replace(',', '.');
}

/** True when the text is a finite number once normalised. */
function isNumberText(text: string): boolean {
  const normalised = normaliseNumber(text);
  return normalised !== '' && Number.isFinite(Number(normalised));
}

/** True when the text is a real calendar day written `yyyy-mm-dd`. */
function isIsoDayText(text: string): boolean {
  const match = ISO_DAY.exec(text.trim());
  if (!match) {
    return false;
  }
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

/**
 * Do the draft's typed values parse for the field type? Number fields need
 * finite numbers (a decimal comma is fine) and date fields real `yyyy-mm-dd`
 * days. Keeps Apply off instead of applying a filter that silently matches
 * nothing. Other types and valueless operators always pass.
 *
 * @param draft - The editor state.
 * @param type - Type of the draft's field.
 * @returns Whether every typed value parses.
 */
export function draftValuesParse(draft: FilterDraft, type: FilterField['type'] | undefined): boolean {
  if (isValueless(draft.operator) || (type !== 'number' && type !== 'date')) {
    return true;
  }
  const values = draft.operator === 'between' ? [draft.value, draft.to] : [draft.value];
  const parses = type === 'number' ? isNumberText : isIsoDayText;
  return values.every(parses);
}

/**
 * Turns a draft into a filter: no value for `empty`/`notEmpty`, a pair for
 * `between`, a comma-separated list for `in`. Number fields have their
 * decimal comma turned into a dot.
 *
 * @param draft - The editor state.
 * @param type - Type of the draft's field, when known.
 * @returns The filter it describes.
 */
export function toFilter(draft: FilterDraft, type?: FilterField['type']): Filter {
  if (isValueless(draft.operator)) {
    return { field: draft.field, operator: draft.operator };
  }
  const clean = type === 'number' ? normaliseNumber : (text: string) => text;
  if (draft.operator === 'between') {
    return {
      field: draft.field,
      operator: draft.operator,
      value: [clean(draft.value), clean(draft.to)],
    };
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
  return { field: draft.field, operator: draft.operator, value: clean(draft.value) };
}
