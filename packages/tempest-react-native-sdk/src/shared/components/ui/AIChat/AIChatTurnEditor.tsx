import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { Button } from '../Button';
import { Textarea } from '../Textarea';
import type { AIChatMessage, AIChatStrings } from './aiChatTurns';
import { createStyles } from './styles.module';

/**
 * Inline editor of a user turn. Closes only when `onEditSubmit` resolves; a
 * rejection keeps it open with the draft and goes to `onEditError`.
 */
export function AIChatTurnEditor({
  message,
  strings,
  onEditSubmit,
  onEditError,
  onClose,
}: {
  message: AIChatMessage;
  strings: AIChatStrings;
  onEditSubmit: (message: AIChatMessage, text: string) => void | Promise<void>;
  onEditError?: (error: unknown) => void;
  onClose: () => void;
}) {
  const styles = useStyles(createStyles);
  const [draft, setDraft] = useState(message.content);
  const [saving, setSaving] = useState(false);

  const submit = async (): Promise<void> => {
    const text = draft.trim();
    if (!text || saving) return;
    setSaving(true);
    try {
      await onEditSubmit(message, text);
      onClose();
    } catch (error) {
      onEditError?.(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.editor}>
      <Textarea
        accessibilityLabel={strings.editing}
        value={draft}
        rows={Math.min(draft.split('\n').length + 1, 10)}
        onChangeText={setDraft}
      />
      <View style={styles.editActions}>
        <Button label={strings.cancel} variant="ghost" size="sm" onPress={onClose} />
        <Button
          label={strings.save}
          size="sm"
          disabled={saving || draft.trim() === ''}
          onPress={() => void submit()}
        />
      </View>
    </View>
  );
}
