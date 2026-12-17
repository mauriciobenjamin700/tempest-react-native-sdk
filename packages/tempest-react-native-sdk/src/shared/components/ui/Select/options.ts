/**
 * The shape every option list in the SDK shares: `Select`, `MultiSelect` and
 * `Combobox` all accept an array of it.
 *
 * `value` is always a `string`, because that is what the pickers hand back in
 * `onChange` whatever the option was built from, so a list built from numbers
 * can be compared with `===` against what the control emits.
 */
export type OptionEntry = {
  value: string;
  label: string;
};

/**
 * The value {@link withAllOption} gives its entry, exported so filter code
 * compares against a name instead of a magic string.
 *
 * @example
 * const where = status === ALL_OPTION_VALUE ? {} : { status };
 */
export const ALL_OPTION_VALUE = 'all';

/** Default label of the {@link withAllOption} entry (PT-BR, as the web SDK). */
export const DEFAULT_ALL_OPTION_LABEL = 'Todos';

/** Default label of the {@link withEmptyOption} entry (PT-BR, as the web SDK). */
export const DEFAULT_EMPTY_OPTION_LABEL = '— Não definido —';

type OptionLike = { value: string | number; label: string };

/**
 * Turns a `value → label` map into the option list `Select`, `MultiSelect`
 * and `Combobox` take. Every key becomes a string `value`.
 *
 * A `Map` keeps the order it was written in; a plain object does too except
 * for integer-like keys, which JavaScript enumerates first and in ascending
 * order. When the business order of a numeric scale is not ascending, pass a
 * `Map`.
 *
 * @param source - A record or a `Map` from value to label.
 * @returns A new array, one entry per key.
 *
 * @example
 * <Select aria-label="Status" variant="chip" options={toOptions({ active: 'Ativo' })} />
 */
export function toOptions(
  source: Readonly<Record<string, string>> | ReadonlyMap<string | number, string>
): OptionEntry[] {
  const entries: Iterable<readonly [string | number, string]> =
    source instanceof Map ? source.entries() : Object.entries(source);
  return Array.from(entries, ([value, label]) => ({ value: String(value), label }));
}

/**
 * Prepends the "no filter" entry ({@link ALL_OPTION_VALUE}) to an option
 * list. A filter needs it as a real option, not as a placeholder, so the
 * screen can tell whether the column is filtered.
 *
 * @param options - The list to extend. It is not mutated.
 * @param label - The entry label. Default `'Todos'`; another language passes
 *   `useOptionLabels().all`.
 * @returns A new array with the entry first.
 */
export function withAllOption<T extends OptionLike>(
  options: readonly T[],
  label: string = DEFAULT_ALL_OPTION_LABEL
): (T | OptionEntry)[] {
  return [{ value: ALL_OPTION_VALUE, label }, ...options];
}

/**
 * Prepends the empty entry (`value: ''`) a nullable field needs, for an empty
 * choice with a name of its own ("Particular"). When empty only means "not
 * chosen yet", `Select`'s `placeholder` with `clearable` covers it.
 *
 * @param options - The list to extend. It is not mutated.
 * @param label - The entry label. Default `'— Não definido —'`; another
 *   language passes `useOptionLabels().empty`.
 * @returns A new array with the entry first.
 */
export function withEmptyOption<T extends OptionLike>(
  options: readonly T[],
  label: string = DEFAULT_EMPTY_OPTION_LABEL
): (T | OptionEntry)[] {
  return [{ value: '', label }, ...options];
}
