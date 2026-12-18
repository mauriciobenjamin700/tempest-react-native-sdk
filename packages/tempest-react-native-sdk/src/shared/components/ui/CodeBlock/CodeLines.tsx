import { Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { createStyles } from './styles.module';
import type { Token } from './tokenize';

type CodeLinesProps = {
  lines: Token[][];
  showLineNumbers: boolean;
  marked: ReadonlySet<number>;
  wrap: boolean;
};

/**
 * The lines of a {@link CodeBlock}: one row per source line, each token in its
 * syntax color. Line numbers are hidden from assistive technology and are not
 * part of the selectable text, so they never land in a copy.
 */
export function CodeLines({ lines, showLineNumbers, marked, wrap }: CodeLinesProps) {
  const styles = useStyles(createStyles);

  return (
    <View style={styles.code}>
      {lines.map((tokens, index) => (
        <View
          key={index}
          testID={marked.has(index + 1) ? 'code-line-marked' : 'code-line'}
          style={[styles.line, marked.has(index + 1) && styles.marked]}>
          {showLineNumbers ? (
            <Text style={styles.lineNumber} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {index + 1}
            </Text>
          ) : null}
          <Text selectable style={[styles.lineContent, wrap && styles.wrapContent]}>
            {tokens.length === 0
              ? ' '
              : tokens.map((token, tokenIndex) => (
                  <Text key={tokenIndex} style={styles[token.kind]}>
                    {token.value}
                  </Text>
                ))}
          </Text>
        </View>
      ))}
    </View>
  );
}
