import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';

import type { MarkdownAlign, MarkdownBlock, MarkdownInline } from './parse';
import type { createStyles } from './styles.module';

type TableProps = {
  block: Extract<MarkdownBlock, { type: 'table' }>;
  inline: (nodes: readonly MarkdownInline[]) => ReactNode;
  styles: ReturnType<typeof createStyles>;
  label: string;
};

/** `textAlign` for a column, or nothing for the default. */
function alignOf(align: MarkdownAlign | undefined): { textAlign: 'left' | 'center' | 'right' } | undefined {
  return align ? { textAlign: align } : undefined;
}

/**
 * A Markdown table in its own horizontal scroll box, so a wide table never
 * squeezes the page. Rows are laid out as flex rows of fixed-range cells (no
 * HTML table layout in React Native), so very uneven content may not align
 * column widths as tightly as on the web.
 */
export function MarkdownTable({ block, inline, styles, label }: TableProps) {
  const row = (cells: MarkdownInline[][], head: boolean, key: string) => (
    <View key={key} style={styles.row} accessibilityRole={head ? 'header' : undefined}>
      {cells.map((cell, index) => (
        <View key={index} style={[styles.cell, head && styles.headCell, { flex: 1 }]}>
          <Text style={[styles.text, head && styles.headText, alignOf(block.align[index])]}>{inline(cell)}</Text>
        </View>
      ))}
    </View>
  );

  return (
    <ScrollView horizontal accessibilityLabel={label} testID="markdown-table">
      <View style={styles.table}>
        {row(block.head, true, 'head')}
        {block.rows.map((cells, index) => row(cells, false, `row-${index}`))}
      </View>
    </ScrollView>
  );
}
