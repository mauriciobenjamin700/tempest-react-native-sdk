import { type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { PAGINATION_MESSAGES } from '../../../../services/i18n/messages/pagination';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { useViewportBreakpoint } from '../internal/breakpoints';
import { buildRange, mergePageSizes } from './buildRange';
import { PageButton } from './PageButton';
import { PageNumbers } from './PageNumbers';
import { PageSizes } from './PageSizes';
import { createStyles } from './styles.module';

/**
 * Props of {@link Pagination}. Mirrors the web SDK `PaginationProps`.
 *
 * Platform divergences: `className` becomes `style`. There is no `<select>`
 * on native, so the page-size control is a row of radio chips labelled
 * "{size} / página". `compactOnMobile` reads the viewport width via
 * `useViewportBreakpoint` with the same 640 breakpoint as the web media
 * query. The extra `locale` prop picks the SDK table (English for
 * `en`/`en-*`, PT-BR otherwise) and skips the app catalog; without it the
 * `I18nProvider` catalog (`tempest.pagination.*`) and locale decide.
 */
export type PaginationProps = {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  pageSize?: number;
  onPageSizeChange?: (size: number) => void;
  /** Sizes offered by the size control. Default `[10, 25, 50, 100]`; the current `pageSize` is merged in. */
  pageSizeOptions?: number[];
  /** Total items count; if provided, renders the "N resultados" summary. */
  totalItems?: number;
  /** Pages kept around the current one; ~`siblingCount + 4` buttons render. Default 3. */
  siblingCount?: number;
  /**
   * Below 640 wide, drop to `‹` / `›` plus the summary and hide the numbered
   * buttons and the size control. Default `true`. Pass `false` in a
   * mobile-first app: the numbers stay and scroll horizontally on their own.
   */
  compactOnMobile?: boolean;
  /** Language of the labels. Default: the `I18nProvider` locale, else `'pt-BR'`. Native-only addition. */
  locale?: TempestLocale;
  style?: StyleProp<ViewStyle>;
};

const DEFAULT_PAGE_SIZE_OPTIONS: number[] = [10, 25, 50, 100];

/**
 * Numeric pagination controls: summary, previous/next arrows, numbered pages
 * with `…` gaps and an optional page-size control. Renders nothing when there
 * is a single page and no size control.
 *
 * @example
 * <Pagination page={page} totalPages={12} onPageChange={setPage} totalItems={240} />
 */
export function Pagination({
  page,
  totalPages,
  onPageChange,
  pageSize,
  onPageSizeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  totalItems,
  siblingCount = 3,
  compactOnMobile = true,
  locale,
  style,
}: PaginationProps) {
  const styles = useStyles(createStyles);
  const { below } = useViewportBreakpoint();
  const text = useTempestText(PAGINATION_MESSAGES, locale);
  const compact = compactOnMobile && below('sm');

  if (totalPages <= 1 && !onPageSizeChange) return null;

  const summary =
    typeof totalItems === 'number'
      ? text.plural('tempest.pagination.results', totalItems)
      : text.t('tempest.pagination.pageOf', { page, total: totalPages });

  return (
    <View style={[styles.wrapper, style]}>
      <Text style={styles.summary}>{summary}</Text>
      <View style={styles.controls}>
        <PageButton
          text="‹"
          accessibilityLabel={text.t('tempest.pagination.previous')}
          disabled={page <= 1}
          onPress={() => onPageChange(Math.max(1, page - 1))}
        />
        {compact ? null : (
          <PageNumbers
            pages={buildRange(page, totalPages, siblingCount)}
            page={page}
            onPageChange={onPageChange}
            pageLabel={(entry) => text.t('tempest.pagination.goTo', { page: entry })}
            scrollable={!compactOnMobile}
          />
        )}
        <PageButton
          text="›"
          accessibilityLabel={text.t('tempest.pagination.next')}
          disabled={page >= totalPages}
          onPress={() => onPageChange(Math.min(totalPages, page + 1))}
        />
      </View>
      {onPageSizeChange && !compact ? (
        <PageSizes
          sizes={mergePageSizes(pageSize, pageSizeOptions)}
          pageSize={pageSize}
          label={text.t('tempest.pagination.pageSize')}
          optionLabel={(size) => text.t('tempest.pagination.pageSizeOption', { size })}
          onPageSizeChange={onPageSizeChange}
        />
      ) : null}
    </View>
  );
}
