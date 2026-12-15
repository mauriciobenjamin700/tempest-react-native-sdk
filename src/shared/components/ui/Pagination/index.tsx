import {
  type StyleProp,
  Text,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '@/shared/hooks';

import { formatMessage, pickMessages } from '../internal/messages';
import { buildRange, mergePageSizes } from './buildRange';
import { PAGINATION_MESSAGES } from './messages';
import { PageButton } from './PageButton';
import { PageNumbers } from './PageNumbers';
import { createStyles } from './styles.module';

/**
 * Props of {@link Pagination}. Mirrors the web SDK `PaginationProps`.
 *
 * Platform divergences: `className` becomes `style`. There is no `<select>`
 * on native, so the page-size control is a row of radio chips labelled
 * "{size} / página". `compactOnMobile` reads the window width
 * (`useWindowDimensions`) with the same 640 breakpoint as the web media
 * query. The extra `locale` prop picks the catalog (PT-BR default, English
 * for `en`/`en-*`), since the native SDK has no `I18nProvider`.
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
  /** Language of the labels. Default `'pt-BR'`. Native-only addition. */
  locale?: string;
  style?: StyleProp<ViewStyle>;
};

const DEFAULT_PAGE_SIZE_OPTIONS: number[] = [10, 25, 50, 100];
const COMPACT_BREAKPOINT = 640;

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
  const { width } = useWindowDimensions();
  const text = pickMessages(PAGINATION_MESSAGES, locale);
  const compact = compactOnMobile && width < COMPACT_BREAKPOINT;

  if (totalPages <= 1 && !onPageSizeChange) return null;

  const summary =
    typeof totalItems === 'number'
      ? formatMessage(totalItems === 1 ? text.resultsOne : text.resultsOther, {
          count: totalItems,
        })
      : formatMessage(text.pageOf, { page, total: totalPages });

  return (
    <View style={[styles.wrapper, style]}>
      <Text style={styles.summary}>{summary}</Text>
      <View style={styles.controls}>
        <PageButton
          text="‹"
          accessibilityLabel={text.previous}
          disabled={page <= 1}
          onPress={() => onPageChange(Math.max(1, page - 1))}
        />
        {compact ? null : (
          <PageNumbers
            pages={buildRange(page, totalPages, siblingCount)}
            page={page}
            onPageChange={onPageChange}
            pageLabel={(entry) => formatMessage(text.goTo, { page: entry })}
            scrollable={!compactOnMobile}
          />
        )}
        <PageButton
          text="›"
          accessibilityLabel={text.next}
          disabled={page >= totalPages}
          onPress={() => onPageChange(Math.min(totalPages, page + 1))}
        />
      </View>
      {onPageSizeChange && !compact ? (
        <View role="radiogroup" accessibilityLabel={text.pageSize} style={styles.sizes}>
          {mergePageSizes(pageSize, pageSizeOptions).map((size) => (
            <PageButton
              key={size}
              role="radio"
              text={formatMessage(text.pageSizeOption, { size })}
              active={size === pageSize}
              onPress={() => onPageSizeChange(size)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}
