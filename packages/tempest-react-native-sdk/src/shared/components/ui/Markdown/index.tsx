import { Linking, type StyleProp, type TextProps, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import type { TempestLocale } from '../../../../services/i18n/tempestLocale';

import { Block } from './Block';
import { type MarkdownAlign, type MarkdownBlock, type MarkdownInline, parseInline, parseMarkdown } from './parse';
import { createStyles } from './styles.module';

export { parseInline, parseMarkdown };
export type { MarkdownAlign, MarkdownBlock, MarkdownInline };

/**
 * Props of {@link Markdown}. Same as the web SDK (`source`, `headingOffset`,
 * `highlightCode`, `showLineNumbers`, `linkProps`, `locale`).
 *
 * Platform divergences: `linkProps` are `Text` props (no `target`/`rel`; a
 * link opens through `onLinkPress`, default `Linking.openURL`); `className`
 * and HTML attributes become `style`.
 */
export type MarkdownProps = {
  /** The Markdown source. */
  source: string;
  /** Heading level the document's `#` maps to. Default 2. Only picks the size on native. */
  headingOffset?: number;
  /** Render fenced code with `CodeBlock` (copy button, line numbers). Default `true`. */
  highlightCode?: boolean;
  /** Show line numbers in fenced code. Default `false`. */
  showLineNumbers?: boolean;
  /** Extra props for every link `Text`. */
  linkProps?: Omit<TextProps, 'children' | 'onPress'>;
  /** Called with the vetted URL when a link is pressed. Default: `Linking.openURL`. */
  onLinkPress?: (href: string) => void;
  /**
   * Language of the words the renderer adds (`tempest.markdown.table`, the
   * `CodeBlock` and `CopyButton` keys). Default: the `I18nProvider` locale,
   * else `'pt-BR'`.
   */
  locale?: TempestLocale;
  style?: StyleProp<ViewStyle>;
};

/**
 * Open a vetted link with the OS. A rejection (no app handles the scheme) is
 * swallowed: there is nothing to show for it beyond the link not opening.
 */
function openLink(href: string): void {
  Linking.openURL(href).catch(() => undefined);
}

/**
 * Rendered Markdown, from a node tree — never from an HTML string, and with no
 * new dependency: the parser is the web SDK's, ported as-is.
 *
 * Supported subset (the web SDK's): ATX headings, paragraphs, emphasis
 * (`**`, `*`/`_`, `~~`), inline code, links and images, hard breaks, fenced
 * code, block quotes, ordered and bullet lists (nested), GFM tables and
 * thematic breaks. Raw HTML is shown as text, never interpreted, so a
 * `<script>` in a comment is just characters.
 *
 * Link and image URLs go through a scheme **allowlist** (`http`, `https`,
 * `mailto`, `tel`, `sms`, plus relative; raster `data:image` for images), so
 * `[click](javascript:alert(1))` renders as plain text. Images in a paragraph
 * become full-width blocks (16:9, `contain`), since their size is unknown
 * until loaded; an image nested in a link or emphasis shows its alt text.
 *
 * @example
 * <Markdown source={comentario.corpo} />
 * <Markdown source={resposta} locale="en" onLinkPress={(href) => router.push(href)} />
 */
export function Markdown({
  source,
  headingOffset = 2,
  highlightCode = true,
  showLineNumbers = false,
  linkProps,
  onLinkPress = openLink,
  locale,
  style,
}: MarkdownProps) {
  const styles = useStyles(createStyles);
  const blocks = parseMarkdown(source);
  const options = { styles, onLinkPress, linkProps, headingOffset, highlightCode, showLineNumbers, locale };

  return (
    <View style={[styles.root, style]}>
      {blocks.map((block, index) => (
        <Block key={index} block={block} options={options} />
      ))}
    </View>
  );
}
