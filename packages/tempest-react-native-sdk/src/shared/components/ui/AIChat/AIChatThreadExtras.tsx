import { Pressable, Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import type { AIChatStrings } from './aiChatTurns';
import { createStyles } from './styles.module';

/** Prompts offered on an empty transcript; pressing one sends it. */
export function AIChatSuggestions({
  suggestions,
  strings,
  onPick,
}: {
  suggestions: readonly string[];
  strings: AIChatStrings;
  onPick: (text: string) => void;
}) {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.suggestions}>
      <Text style={styles.meta}>{strings.emptyHint}</Text>
      {suggestions.map((suggestion) => (
        <Pressable
          key={suggestion}
          accessibilityRole="button"
          onPress={() => onPick(suggestion)}
          style={({ pressed }) => [styles.suggestion, pressed && styles.suggestionPressed]}>
          <Text style={styles.text}>{suggestion}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** "Thinking…" row shown while a request is out and nothing streamed yet. */
export function AIChatThinking({ strings }: { strings: AIChatStrings }) {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.thinking}>
      <View style={styles.dots} aria-hidden>
        <View style={styles.dot} />
        <View style={styles.dot} />
        <View style={styles.dot} />
      </View>
      <Text style={styles.meta}>{strings.thinking}</Text>
    </View>
  );
}

/** Floating button that scrolls back to the newest turn. */
export function AIChatJumpButton({ strings, onPress }: { strings: AIChatStrings; onPress: () => void }) {
  const styles = useStyles(createStyles);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={strings.jumpToLatest} onPress={onPress} style={styles.jump}>
      <Text style={styles.actionGlyph}>↓</Text>
    </Pressable>
  );
}
