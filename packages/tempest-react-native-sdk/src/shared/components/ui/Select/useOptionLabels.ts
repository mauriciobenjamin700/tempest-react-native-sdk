import { DEFAULT_ALL_OPTION_LABEL, DEFAULT_EMPTY_OPTION_LABEL } from './options';

/** The labels of the entries `withAllOption` and `withEmptyOption` prepend. */
export type OptionLabels = {
  /** The "no filter" entry — `'Todos'`. */
  all: string;
  /** The empty entry of a nullable field — `'— Não definido —'`. */
  empty: string;
};

const PT_BR_OPTION_LABELS: OptionLabels = {
  all: DEFAULT_ALL_OPTION_LABEL,
  empty: DEFAULT_EMPTY_OPTION_LABEL,
};

/**
 * The labels of the "all" and "empty" option entries in the active language.
 *
 * Same name and return shape as the web SDK hook, so screens port unchanged.
 * Divergence: it does not read the `I18nProvider` catalog yet, so it returns the
 * PT-BR labels (what the web hook returns without an `I18nProvider`); the
 * object is a module constant, stable across renders.
 *
 * @returns The two labels.
 *
 * @example
 * const labels = useOptionLabels();
 * <Select aria-label="Status" options={withAllOption(toOptions(STATUS), labels.all)} />
 */
export function useOptionLabels(): OptionLabels {
  return PT_BR_OPTION_LABELS;
}
