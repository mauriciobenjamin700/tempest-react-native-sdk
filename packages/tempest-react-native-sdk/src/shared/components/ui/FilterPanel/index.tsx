import { Children, isValidElement, type ReactNode, useState } from 'react';
import { Platform, type StyleProp, Text, View, type ViewProps, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { renderTextChildren, textOf } from '../../../utils/renderTextChildren';
import { FILTER_PANEL_MESSAGES } from '../../../../services/i18n/messages/filterPanel';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { Button } from '../Button';
import { Card } from '../Card';
import { panelColumns } from './grid';
import { createStyles } from './styles.module';

/** Labels the panel writes itself. Mirrors the web SDK `FilterPanelLabels`. */
export type FilterPanelLabels = {
  /** Default title. `tempest.filterPanel.title` (`"Filtros"` / `"Filters"`). */
  title: string;
  /** The clear button. `tempest.filterPanel.clear` (`"Limpar filtros"` / `"Clear filters"`). */
  clear: string;
  /** The apply button. `tempest.filterPanel.apply` (`"Filtrar"` / `"Apply filters"`). */
  apply: string;
};

/**
 * Props of {@link FilterPanel}. Mirrors the web SDK `FilterPanelProps`.
 *
 * Platform divergences: `minFieldWidth` is a number in dp (default `192`, the
 * web `12rem`); `columns` is a fixed number (the web `ResponsiveValue` follows
 * viewport breakpoints the native SDK has no `Grid` for); `locale` follows
 * the `I18nProvider`, else `"pt-BR"`; there is no `<form>`, so Enter in a field does not apply on
 * its own — wire `onSubmitEditing` of the inputs to the same handler.
 */
export type FilterPanelProps = Omit<ViewProps, 'style' | 'children'> & {
  /** The filter controls — `Input`, `SegmentedControl`, … One grid cell each. */
  children: ReactNode;
  /** Heading. Default from `locale`. A string renders as a heading; a node renders as given. */
  title?: ReactNode;
  /** Header actions that are not fields — "Exportar CSV". */
  actions?: ReactNode;
  /** Return the screen to its initial filters. Renders the clear button only when set. */
  onClear?: () => void;
  /** Publish the draft. Renders the apply button only when set. */
  onApply?: () => void;
  /** Disable the apply button — pass `!filters.isDirty`. */
  applyDisabled?: boolean;
  /** Language of the default title and button labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Override any of the labels; wins over the catalog. */
  labels?: Partial<FilterPanelLabels>;
  /** Narrowest a field may get before the grid drops a column, in dp. */
  minFieldWidth?: number;
  /** Fixed columns. Replaces `minFieldWidth`. */
  columns?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * The frame around a fixed set of filters: a card with a title, a grid of
 * the fields the screen declares, and the actions that belong to no field —
 * clear, apply, export. Stateless; pair it with a draft-filters hook.
 *
 * The column count follows the **panel's** width (measured with `onLayout`),
 * so the same panel fits a phone, a tablet and a side sheet. Cells align to
 * the top, the header wraps, and apply always comes last. Each field cell is
 * keyed by its child's key, so a field shown conditionally never remounts
 * the fields after it.
 *
 * Accessibility: on web the card is a `role="search"` landmark named by the
 * title, like the web SDK `<form role="search">`. Native has no landmark:
 * `accessibilityRole="search"` means "this is a search text field" on iOS
 * and Android, so there the card carries no role, only the label.
 *
 * @example
 * <FilterPanel onApply={apply} onClear={clear} applyDisabled={!isDirty}>
 *   <Input label="Busca" value={draft.search} onChangeText={(search) => set({ search })} />
 * </FilterPanel>
 */
export function FilterPanel({
  children,
  title,
  actions,
  onClear,
  onApply,
  applyDisabled = false,
  locale,
  labels,
  minFieldWidth = 192,
  columns,
  style,
  ...rest
}: FilterPanelProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const [width, setWidth] = useState(0);
  const t = useTempestText(FILTER_PANEL_MESSAGES, locale).t;
  const text: FilterPanelLabels = {
    title: labels?.title ?? t('tempest.filterPanel.title'),
    clear: labels?.clear ?? t('tempest.filterPanel.clear'),
    apply: labels?.apply ?? t('tempest.filterPanel.apply'),
  };
  const heading = title ?? text.title;
  const gap = theme.spacing.md;
  const count = panelColumns(width, minFieldWidth, gap, columns);
  const cellWidth = width > 0 ? (width - gap * (count - 1)) / count : undefined;

  return (
    <Card
      accessibilityRole={Platform.OS === 'web' ? 'search' : undefined}
      aria-label={textOf(heading)}
      style={[styles.panel, style]}
      {...rest}>
      <View style={styles.header}>
        <View style={styles.titleCell}>
          {renderTextChildren(heading, (value) => (
            <Text role="heading" style={styles.title}>
              {value}
            </Text>
          ))}
        </View>
        <View style={styles.actions}>
          {renderTextChildren(actions, styles.actionText)}
          {onClear ? <Button label={text.clear} size="sm" variant="ghost" onPress={onClear} /> : null}
          {onApply ? (
            <Button label={text.apply} size="sm" disabled={applyDisabled} onPress={onApply} />
          ) : null}
        </View>
      </View>
      <View
        style={[styles.fields, { gap }]}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {Children.toArray(children).map((child, index) => (
          <View
            key={(isValidElement(child) && child.key) || index}
            style={cellWidth === undefined ? styles.cellFull : { width: cellWidth }}>
            {renderTextChildren(child, styles.actionText)}
          </View>
        ))}
      </View>
    </Card>
  );
}
