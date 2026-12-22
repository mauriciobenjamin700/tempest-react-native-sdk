import { type ReactNode, useState } from 'react';
import {
  type StyleProp,
  Text,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { Button } from '../Button';
import { Tag } from '../Tag';
import { draftFor, type FilterDraft, draftValuesParse, toFilter } from './draft';
import { FilterEditor } from './FilterEditor';
import { describeFilter, type Filter, type FilterField, filterStrings, isComplete } from './filterModel';
import { createStyles } from './styles.module';

export { applyFilters } from './filterApply';
export {
  describeFilter,
  type Filter,
  type FilterField,
  type FilterFieldType,
  type FilterOperator,
  type FilterRouteParams,
  filtersFromSearchParams,
  filtersToSearchParams,
  type FiltersToSearchParamsOptions,
  type FilterWords,
  operatorsFor,
} from './filterModel';
export { filtersToQueryParams, type FiltersToQueryParamsOptions } from './filterQuery';

/**
 * Props of {@link FilterBar}. Mirrors the web SDK `FilterBarProps`.
 *
 * Platform divergences: `locale` defaults to `"pt-BR"` because the native
 * SDK has no `I18nProvider`, and `className` becomes `style`.
 */
export type FilterBarProps = Omit<ViewProps, 'style' | 'children'> & {
  /** Fields the user may filter by. */
  fields: readonly FilterField[];
  /** Applied filters. Controlled. */
  value: readonly Filter[];
  /** Next filter set. Combined with AND. */
  onChange: (filters: Filter[]) => void;
  /** Locale for the labels. Default `"pt-BR"`. */
  locale?: 'pt-BR' | 'en';
  /** Rendered at the end of the bar — a "save this view" button, a counter. */
  actions?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * A row of applied filters as removable chips, and a small editor to add
 * another. Filters combine with flat **AND**. Controlled: it only holds the
 * half-filled draft; the applied set is the app's, so it can come from — and
 * go back into — a deep link through `filtersFromSearchParams`.
 *
 * Native layout: the web `<select>`s become option pills (every choice one
 * tap away), number values open the numeric keyboard and date values are
 * typed as `yyyy-mm-dd`. The active-filter count is a polite live region.
 *
 * @example
 * const [filters, setFilters] = useState<Filter[]>([]);
 * <FilterBar fields={FIELDS} value={filters} onChange={setFilters} />
 * const visible = applyFilters(orders, filters);
 */
export function FilterBar({
  fields,
  value,
  onChange,
  locale = 'pt-BR',
  actions,
  style,
  ...rest
}: FilterBarProps) {
  const styles = useStyles(createStyles);
  const strings = filterStrings(locale);
  const [draft, setDraft] = useState<FilterDraft | null>(null);

  const field = draft ? fields.find((candidate) => candidate.name === draft.field) : undefined;
  const pending = draft ? toFilter(draft, field?.type) : null;
  const ready =
    draft !== null && pending !== null && isComplete(pending) && draftValuesParse(draft, field?.type);
  const activeTemplate = value.length === 1 ? strings.active_one : strings.active_other;

  const apply = (): void => {
    if (pending && ready) {
      onChange([...value, pending]);
      setDraft(null);
    }
  };

  return (
    <View style={[styles.bar, style]} {...rest}>
      <View role="list" style={styles.chips}>
        {value.length === 0 && !draft ? renderTextChildren(strings.empty, styles.empty) : null}
        {value.map((filter, index) => {
          const description = describeFilter(filter, fields, locale, strings);
          return (
            <View key={`${filter.field}-${filter.operator}-${index}`} role="listitem">
              <Tag
                variant="primary"
                removeLabel={strings.remove.replace('{description}', description)}
                onRemove={() => onChange(value.filter((_, position) => position !== index))}>
                {description}
              </Tag>
            </View>
          );
        })}
      </View>
      {draft && field ? (
        <FilterEditor
          fields={fields}
          field={field}
          draft={draft}
          strings={strings}
          ready={ready}
          onChange={setDraft}
          onApply={apply}
          onCancel={() => setDraft(null)}
        />
      ) : (
        <View style={styles.actions}>
          <Button
            label={`+ ${strings.add}`}
            size="sm"
            variant="secondary"
            disabled={fields.length === 0}
            onPress={() => setDraft(draftFor(fields[0]))}
          />
          {value.length > 0 ? (
            <Button label={strings.clear} size="sm" variant="ghost" onPress={() => onChange([])} />
          ) : null}
          {renderTextChildren(actions, styles.empty)}
        </View>
      )}
      <Text accessibilityLiveRegion="polite" role="status" style={styles.liveRegion}>
        {activeTemplate.replace('{count}', String(value.length))}
      </Text>
    </View>
  );
}
