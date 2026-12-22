/**
 * The filter model behind `FilterBar`, ported from the web SDK
 * `filter-model.ts`: what a field can be compared with, how a filter reads in
 * words, and how a filter set round-trips through URL search params (which
 * Expo Router deep links carry too).
 *
 * Flat AND, deliberately: nested `(a OR b) AND c` groups need a tree UI and a
 * different serialization.
 *
 * @module
 */

/** Comparison a filter can make. */
export type FilterOperator =
  | 'eq'
  | 'ne'
  | 'contains'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'between'
  | 'in'
  | 'empty'
  | 'notEmpty';

/** Kind of value a field holds, which decides its operators and its input. */
export type FilterFieldType = 'text' | 'number' | 'date' | 'select' | 'boolean';

/** One filterable field. */
export interface FilterField {
  /** Key sent to the backend. */
  name: string;
  /** What the user sees. */
  label: string;
  type: FilterFieldType;
  /** Choices for `select`. */
  options?: readonly { value: string; label: string }[];
  /** Restrict or reorder the operators offered. Defaults per type. */
  operators?: readonly FilterOperator[];
  /** Placeholder for the value input. */
  placeholder?: string;
}

/** One applied filter. */
export interface Filter {
  field: string;
  operator: FilterOperator;
  /** `between` carries a pair; `in` carries a list; `empty`/`notEmpty` carry nothing. */
  value?: string | readonly string[];
}

/** Operators offered per field type, in the order they appear. */
const OPERATORS_BY_TYPE: Record<FilterFieldType, FilterOperator[]> = {
  text: ['contains', 'eq', 'ne', 'empty', 'notEmpty'],
  number: ['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'between'],
  date: ['eq', 'gt', 'gte', 'lt', 'lte', 'between'],
  select: ['eq', 'ne', 'in', 'empty', 'notEmpty'],
  boolean: ['eq'],
};

/** Operators that take no value at all. */
const VALUELESS: ReadonlySet<FilterOperator> = new Set(['empty', 'notEmpty']);

/** Operators that take more than one value. */
const MULTI: ReadonlySet<FilterOperator> = new Set(['between', 'in']);

/** The operators a field offers. */
export function operatorsFor(field: FilterField): FilterOperator[] {
  return [...(field.operators ?? OPERATORS_BY_TYPE[field.type])];
}

/** Label of an operator, from the SDK's built-in table. */
export function operatorLabel(operator: FilterOperator, locale: 'pt-BR' | 'en' = 'pt-BR'): string {
  return FILTER_STRINGS[locale].operators[operator] ?? operator;
}

/** True when the operator needs no value input. */
export function isValueless(operator: FilterOperator): boolean {
  return VALUELESS.has(operator);
}

/** True when the operator takes several values. */
export function isMulti(operator: FilterOperator): boolean {
  return MULTI.has(operator);
}

/**
 * Is this filter complete enough to apply?
 *
 * An incomplete filter is not an error to shout about — it is a half-filled form.
 * The component uses this to keep "Add" disabled, which says the same thing without
 * a message nobody asked for.
 */
export function isComplete(filter: Filter): boolean {
  if (isValueless(filter.operator)) return true;
  const { value } = filter;
  if (value === undefined) return false;
  if (Array.isArray(value)) {
    if (filter.operator === 'between') return value.length === 2 && value.every(Boolean);
    return value.length > 0 && value.every(Boolean);
  }
  return String(value).trim() !== '';
}

/** Human text for one value, resolving a `select` option to its label. */
function valueLabel(field: FilterField | undefined, raw: string): string {
  const option = field?.options?.find((candidate) => candidate.value === raw);
  return option ? option.label : raw;
}

/**
 * The words {@link describeFilter} puts between a field and its values: the
 * operator names and the joiner of a `between` range.
 */
export interface FilterWords {
  /** One name per operator — `eq` → `"é"`. */
  operators: Readonly<Record<FilterOperator, string>>;
  /** Joins the two ends of a `between` range — `"e"`, `"and"`. */
  and: string;
}

/**
 * One filter, in words: `"Status é Pago"`.
 *
 * Used for the chip and for the screen-reader announcement, from the same source —
 * a chip that reads `status=eq:paid` to a sighted user and something else to a
 * screen reader would be two different truths.
 */
export function describeFilter(
  filter: Filter,
  fields: readonly FilterField[],
  locale: 'pt-BR' | 'en' = 'pt-BR',
  words: FilterWords = FILTER_STRINGS[locale],
): string {
  const field = fields.find((candidate) => candidate.name === filter.field);
  const name = field?.label ?? filter.field;
  const operator = words.operators[filter.operator] ?? filter.operator;
  if (isValueless(filter.operator)) return `${name} ${operator}`;

  const values = Array.isArray(filter.value)
    ? filter.value.map((raw) => valueLabel(field, raw))
    : [valueLabel(field, String(filter.value ?? ''))];

  if (filter.operator === 'between' && values.length === 2) {
    return `${name} ${operator} ${values[0]} ${words.and} ${values[1]}`;
  }
  return `${name} ${operator} ${values.join(', ')}`;
}

/** Default operator for a field — the first one it offers. */
export function defaultOperator(field: FilterField): FilterOperator {
  return operatorsFor(field)[0] ?? 'eq';
}

/**
 * Search params as Expo Router hands them out (`useLocalSearchParams`) and
 * takes them in (`router.setParams`, `href.params`): one key per param, a
 * repeated param as an array.
 */
export type FilterRouteParams = Record<string, string | string[] | undefined>;

/** Options of {@link filtersToSearchParams}. */
export interface FiltersToSearchParamsOptions {
  /**
   * `'searchParams'` (default) returns a `URLSearchParams`; `'object'`
   * returns an Expo Router params object, a repeated field as an array.
   */
  format?: 'searchParams' | 'object';
}

/**
 * Encodes one filter as its param value: `operator:value`, `|` between the
 * values of a multi-value operator, the bare operator for a valueless one.
 *
 * @param filter - A complete filter.
 * @returns The param value.
 */
function encodeFilter(filter: Filter): string {
  const value = Array.isArray(filter.value) ? filter.value.join('|') : (filter.value ?? '');
  return isValueless(filter.operator) ? filter.operator : `${filter.operator}:${value}`;
}

/**
 * Serialize filters into URL search params.
 *
 * One param per filter, `field=operator:value`, with `|` between the values of a
 * multi-value operator. A filter set that cannot survive a reload is a filter set
 * people re-enter every time they open a link somebody sent them, so this is part
 * of the model rather than something each app reinvents.
 *
 * Repeated fields are kept: `status=eq:paid&status=eq:sent` is two filters, and
 * collapsing them would silently drop one.
 *
 * On Android and iOS `URLSearchParams` is the WHATWG polyfill Expo installs
 * globally, so no extra dependency is needed. Pass `{ format: 'object' }` to
 * get the Expo Router params object instead (`router.setParams(...)`,
 * `<Link href={{ pathname, params }}>`); a repeated field becomes an array.
 * Divergence: the web SDK only returns `URLSearchParams`.
 *
 * @example
 * router.setParams(filtersToSearchParams(filters, { format: 'object' }));
 *
 * @param filters - Applied filters.
 * @param options - `format` of the result.
 * @returns Params ready to merge into a location or an Expo Router link.
 */
export function filtersToSearchParams(filters: readonly Filter[], options?: { format?: 'searchParams' }): URLSearchParams;
export function filtersToSearchParams(
  filters: readonly Filter[],
  options: { format: 'object' },
): Record<string, string | string[]>;
export function filtersToSearchParams(
  filters: readonly Filter[],
  options: FiltersToSearchParamsOptions = {},
): URLSearchParams | Record<string, string | string[]> {
  const complete = filters.filter(isComplete);
  if (options.format === 'object') {
    const params: Record<string, string | string[]> = {};
    for (const filter of complete) {
      const encoded = encodeFilter(filter);
      const current = Object.prototype.hasOwnProperty.call(params, filter.field) ? params[filter.field] : undefined;
      const next = current === undefined ? encoded : [...(Array.isArray(current) ? current : [current]), encoded];
      Object.defineProperty(params, filter.field, { value: next, enumerable: true, writable: true, configurable: true });
    }
    return params;
  }
  const params = new URLSearchParams();
  for (const filter of complete) params.append(filter.field, encodeFilter(filter));
  return params;
}

/**
 * Flattens either params shape into `[name, value]` pairs, in order, one pair
 * per value of a repeated param; `undefined` values are skipped.
 *
 * @param params - `URLSearchParams` or an Expo Router params object.
 * @returns The pairs.
 */
function paramEntries(params: URLSearchParams | FilterRouteParams): [string, string][] {
  if (params instanceof URLSearchParams) return [...params.entries()];
  return Object.entries(params).flatMap(([name, raw]) =>
    raw === undefined ? [] : (Array.isArray(raw) ? raw : [raw]).map((value): [string, string] => [name, value]),
  );
}

/**
 * Read filters back from URL search params.
 *
 * Anything that does not parse is dropped rather than guessed at: a hand-edited URL
 * is the normal way this input arrives, and rendering a filter the app cannot
 * evaluate would show a list that does not match what the chips claim.
 *
 * Takes `URLSearchParams` or the object Expo Router's `useLocalSearchParams()`
 * returns, where a repeated param is an array (each item is one filter).
 *
 * @example
 * const params = useLocalSearchParams();
 * const filters = filtersFromSearchParams(params, FIELDS);
 *
 * @param params - Params from the location: `URLSearchParams` or an Expo Router params object.
 * @param fields - Known fields; a param naming anything else is ignored.
 * @returns The filters that parsed.
 */
export function filtersFromSearchParams(
  params: URLSearchParams | FilterRouteParams,
  fields: readonly FilterField[],
): Filter[] {
  const known = new Map(fields.map((field) => [field.name, field]));
  const filters: Filter[] = [];

  for (const [name, raw] of paramEntries(params)) {
    const field = known.get(name);
    if (!field) continue;

    const separator = raw.indexOf(':');
    const operator = (separator < 0 ? raw : raw.slice(0, separator)) as FilterOperator;
    if (!operatorsFor(field).includes(operator)) continue;

    if (isValueless(operator)) {
      filters.push({ field: name, operator });
      continue;
    }
    if (separator < 0) continue;

    const rest = raw.slice(separator + 1);
    const value = isMulti(operator) ? rest.split('|') : rest;
    const filter: Filter = { field: name, operator, value };
    if (isComplete(filter)) filters.push(filter);
  }

  return filters;
}

/** Labels the bar needs, per locale. */
export interface FilterStrings {
  add: string;
  apply: string;
  cancel: string;
  clear: string;
  field: string;
  operator: string;
  value: string;
  from: string;
  to: string;
  yes: string;
  no: string;
  /** Name of a chip's remove button, `{description}` being the filter in words. */
  remove: string;
  /** Count of active filters, for one. */
  active_one: string;
  /** Count of active filters, for `{count}` other than one. */
  active_other: string;
  empty: string;
  /** Joins the two ends of a `between` range. */
  and: string;
  /** Placeholder of a date value, which is typed as text on native. */
  datePlaceholder: string;
  /** One name per operator. */
  operators: Record<FilterOperator, string>;
}

const PT_BR: FilterStrings = {
  add: 'Adicionar filtro',
  apply: 'Aplicar',
  cancel: 'Cancelar',
  clear: 'Limpar filtros',
  field: 'Campo',
  operator: 'Condição',
  value: 'Valor',
  from: 'De',
  to: 'Até',
  yes: 'Sim',
  no: 'Não',
  remove: 'Remover filtro: {description}',
  active_one: '{count} filtro ativo',
  active_other: '{count} filtros ativos',
  empty: 'Nenhum filtro',
  and: 'e',
  datePlaceholder: 'AAAA-MM-DD',
  operators: {
    eq: 'é',
    ne: 'não é',
    contains: 'contém',
    gt: 'maior que',
    gte: 'maior ou igual a',
    lt: 'menor que',
    lte: 'menor ou igual a',
    between: 'entre',
    in: 'é um de',
    empty: 'está vazio',
    notEmpty: 'não está vazio',
  },
};

const EN: FilterStrings = {
  add: 'Add filter',
  apply: 'Apply',
  cancel: 'Cancel',
  clear: 'Clear filters',
  field: 'Field',
  operator: 'Condition',
  value: 'Value',
  from: 'From',
  to: 'To',
  yes: 'Yes',
  no: 'No',
  remove: 'Remove filter: {description}',
  active_one: '{count} active filter',
  active_other: '{count} active filters',
  empty: 'No filters',
  and: 'and',
  datePlaceholder: 'YYYY-MM-DD',
  operators: {
    eq: 'is',
    ne: 'is not',
    contains: 'contains',
    gt: 'greater than',
    gte: 'at least',
    lt: 'less than',
    lte: 'at most',
    between: 'between',
    in: 'is any of',
    empty: 'is empty',
    notEmpty: 'is not empty',
  },
};

/** Locale strings for the bar. */
export const FILTER_STRINGS: Readonly<Record<'pt-BR' | 'en', FilterStrings>> = {
  'pt-BR': PT_BR,
  en: EN,
};

/** Locale strings for the bar, by language. */
export function filterStrings(locale: 'pt-BR' | 'en'): FilterStrings {
  return locale === 'en' ? EN : PT_BR;
}
