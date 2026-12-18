import type { ReactNode } from 'react';
import { Text, type TextProps } from 'react-native';

import type { MarkdownInline } from './parse';
import type { createStyles } from './styles.module';

type Styles = ReturnType<typeof createStyles>;

/** How inline nodes render: styles, link handling and the extra link props. */
export type InlineOptions = {
  styles: Styles;
  onLinkPress: (href: string) => void;
  linkProps?: Omit<TextProps, 'children' | 'onPress'>;
};

/**
 * Renders inline nodes, at any depth, as nested `Text`. Every node kind has an
 * arm, links included, so `**[texto](url)**` keeps its words (web #599). An
 * image nested inside other inline content renders as its alt text: React
 * Native cannot lay an image out inside a run of text reliably, and top-level
 * images are lifted into blocks by the paragraph renderer instead.
 *
 * @param nodes - Inline nodes from the parser.
 * @param options - Styles and link behaviour.
 * @returns `Text` children.
 */
export function renderInline(nodes: readonly MarkdownInline[], options: InlineOptions): ReactNode {
  const { styles } = options;
  return nodes.map((node, key) => {
    switch (node.type) {
      case 'text':
        return node.value;
      case 'strong':
        return (
          <Text key={key} style={styles.strong}>
            {renderInline(node.children, options)}
          </Text>
        );
      case 'em':
        return (
          <Text key={key} style={styles.em}>
            {renderInline(node.children, options)}
          </Text>
        );
      case 'del':
        return (
          <Text key={key} style={styles.del}>
            {renderInline(node.children, options)}
          </Text>
        );
      case 'link':
        return (
          <Text
            key={key}
            accessibilityRole="link"
            style={styles.link}
            {...options.linkProps}
            onPress={() => options.onLinkPress(node.href)}>
            {renderInline(node.children, options)}
          </Text>
        );
      case 'code':
        return (
          <Text key={key} style={styles.inlineCode}>
            {node.value}
          </Text>
        );
      case 'image':
        return node.alt;
      case 'break':
        return '\n';
      default: {
        const unhandled: never = node;
        return unhandled;
      }
    }
  });
}

/**
 * Splits a paragraph's inline nodes into runs of text and top-level images,
 * so each image can be its own block while the text around it stays one
 * flowing `Text`.
 *
 * @param nodes - The paragraph's inline nodes.
 * @returns Segments in source order.
 */
export function splitImages(
  nodes: readonly MarkdownInline[]
): ({ kind: 'text'; nodes: MarkdownInline[] } | { kind: 'image'; src: string; alt: string })[] {
  const out: ({ kind: 'text'; nodes: MarkdownInline[] } | { kind: 'image'; src: string; alt: string })[] = [];
  for (const node of nodes) {
    if (node.type === 'image') {
      out.push({ kind: 'image', src: node.src, alt: node.alt });
      continue;
    }
    const last = out[out.length - 1];
    if (last && last.kind === 'text') last.nodes.push(node);
    else out.push({ kind: 'text', nodes: [node] });
  }
  return out.filter((segment) => segment.kind === 'image' || segment.nodes.some((n) => n.type !== 'text' || n.value.trim() !== ''));
}
