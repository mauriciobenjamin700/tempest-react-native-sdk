import type { ReactNode } from 'react';
import { ScrollView, type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';
import { CODE_BLOCK_MESSAGES } from '../../../../services/i18n/messages/codeBlock';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { CopyButton } from '../CopyButton';
import { CodeLines } from './CodeLines';
import { createStyles } from './styles.module';
import { type CodeLanguage, resolveLanguage, type Token, type TokenKind, tokenizeLines } from './tokenize';

export type { CodeLanguage, Token, TokenKind };

/**
 * Props of {@link CodeBlock}. Same as the web SDK (`code`, `language`,
 * `filename`, `showLineNumbers`, `highlightLines`, `copyable`, `maxHeight`,
 * `wrap`, `label`, `locale`).
 *
 * Platform divergences: `className`/HTML attributes become `style`;
 * `maxHeight` takes a number or a percentage (React Native has no other CSS
 * length). The region name reads `tempest.codeBlock.*` and the copy button
 * `tempest.copyButton.*`, both in the `locale` (default: the `I18nProvider`
 * locale, else `"pt-BR"`). The web SDK without an `I18nProvider` mixes a
 * Portuguese region name with an English "Copy" button; here one locale
 * drives both.
 */
export type CodeBlockProps = {
  /** The source to display. Leading and trailing blank lines are trimmed. */
  code: string;
  /** Grammar name or alias (`ts`, `bash`, `json`…). Unknown values render plain. */
  language?: string;
  /** Shown in the header, usually a file path. */
  filename?: ReactNode;
  /** Number the lines. Default `false`. */
  showLineNumbers?: boolean;
  /** 1-based line numbers to mark as the point of the snippet. */
  highlightLines?: readonly number[];
  /** Offer a copy button. Default `true`. */
  copyable?: boolean;
  /** Cap the height; the body scrolls past it. */
  maxHeight?: number | `${number}%`;
  /** Wrap long lines instead of scrolling sideways. Default `false`. */
  wrap?: boolean;
  /** Accessible name for the code region. Defaults to naming the language or the filename. */
  label?: string;
  /** Language of the copy button and the region name. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  style?: StyleProp<ViewStyle>;
};

/**
 * A read-only code sample: syntax colors, optional line numbers, copy button.
 *
 * Colors come from the web SDK's approximate scanner (ported as-is), mapped
 * onto the theme's semantic colors. Long lines scroll sideways unless `wrap`;
 * the text is selectable.
 *
 * @example
 * <CodeBlock code={snippet} language="ts" filename="src/main.ts" showLineNumbers />
 * <CodeBlock code={log} language="bash" maxHeight={280} />
 */
export function CodeBlock({
  code,
  language,
  filename,
  showLineNumbers = false,
  highlightLines,
  copyable = true,
  maxHeight,
  wrap = false,
  label,
  locale,
  style,
}: CodeBlockProps) {
  const styles = useStyles(createStyles);
  const trimmed = code.replace(/^\n+/, '').trimEnd();
  const lines = tokenizeLines(trimmed, language);
  const resolved = resolveLanguage(language);
  const marked = new Set(highlightLines ?? []);
  const text = useTempestText(CODE_BLOCK_MESSAGES, locale);
  const name =
    label ??
    (filename && typeof filename === 'string'
      ? text.t('tempest.codeBlock.file', { filename })
      : resolved === 'plain'
        ? text.t('tempest.codeBlock.block')
        : text.t('tempest.codeBlock.blockIn', { language: resolved }));
  const hasHeader = Boolean(filename) || copyable;
  const body = <CodeLines lines={lines} showLineNumbers={showLineNumbers} marked={marked} wrap={wrap} />;

  return (
    <View style={[styles.wrapper, style]} accessibilityLabel={name} testID="code-block">
      {hasHeader ? (
        <View style={styles.header}>
          {renderTextChildren(filename ?? (resolved === 'plain' ? '' : resolved), styles.filename) ?? <Text />}
          {copyable ? <CopyButton value={trimmed} locale={locale} /> : null}
        </View>
      ) : null}
      <ScrollView style={{ maxHeight }} contentContainerStyle={styles.body} nestedScrollEnabled>
        {wrap ? (
          body
        ) : (
          <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator>
            {body}
          </ScrollView>
        )}
      </ScrollView>
    </View>
  );
}
