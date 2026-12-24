import type { ReactNode } from 'react';
import { Image, Text, View } from 'react-native';

import { MARKDOWN_MESSAGES } from '../../../../services/i18n/messages/markdown';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { CodeBlock } from '../CodeBlock';
import { type InlineOptions, renderInline, splitImages } from './inline';
import type { MarkdownBlock, MarkdownInline } from './parse';
import { MarkdownTable } from './Table';

/** Everything a block needs from the `Markdown` props. */
export type BlockOptions = InlineOptions & {
  headingOffset: number;
  highlightCode: boolean;
  showLineNumbers: boolean;
  /** The `Markdown`'s raw `locale` prop, handed to `CodeBlock` as is so it still reads the catalog. */
  locale?: TempestLocale;
};

/**
 * One Markdown block and its children, rendered with React Native views.
 * Headings get the `header` role (React Native has no heading levels, so the
 * level only picks the size, `h4`–`h6` sharing one); top-level images in a
 * paragraph become their own blocks.
 */
export function Block({ block, options }: { block: MarkdownBlock; options: BlockOptions }) {
  const { styles } = options;
  const text = useTempestText(MARKDOWN_MESSAGES, options.locale);
  const inline = (nodes: readonly MarkdownInline[]): ReactNode => renderInline(nodes, options);
  const children = (nodes: readonly MarkdownBlock[]): ReactNode =>
    nodes.map((child, index) => <Block key={index} block={child} options={options} />);

  switch (block.type) {
    case 'heading': {
      const level = Math.min(6, Math.max(1, block.level + options.headingOffset - 1));
      const size = level >= 4 ? styles.h4 : level === 3 ? styles.h3 : level === 2 ? styles.h2 : styles.h1;
      return (
        <Text accessibilityRole="header" style={size}>
          {inline(block.children)}
        </Text>
      );
    }
    case 'paragraph':
      return (
        <>
          {splitImages(block.children).map((segment, index) =>
            segment.kind === 'image' ? (
              <Image key={index} source={{ uri: segment.src }} accessibilityLabel={segment.alt} accessible style={styles.image} resizeMode="contain" />
            ) : (
              <Text key={index} style={styles.text}>
                {inline(segment.nodes)}
              </Text>
            )
          )}
        </>
      );
    case 'code':
      return options.highlightCode ? (
        <CodeBlock code={block.value} language={block.language ?? undefined} showLineNumbers={options.showLineNumbers} locale={options.locale} />
      ) : (
        <View style={styles.pre}>
          <Text selectable style={styles.preText}>
            {block.value}
          </Text>
        </View>
      );
    case 'quote':
      return <View style={styles.quote}>{children(block.children)}</View>;
    case 'rule':
      return <View style={styles.rule} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />;
    case 'list':
      return (
        <View style={styles.list} accessibilityRole="list">
          {block.items.map((item, index) => (
            <View key={index} style={styles.item}>
              <Text style={styles.marker}>{block.ordered ? `${block.start + index}.` : '•'}</Text>
              <View style={styles.itemBody}>{children(item)}</View>
            </View>
          ))}
        </View>
      );
    case 'table':
      return <MarkdownTable block={block} inline={inline} styles={styles} label={text.t('tempest.markdown.table')} />;
    default:
      return null;
  }
}
