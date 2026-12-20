import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Button } from '../../shared/components/ui/Button';
import { ThemedText } from '../../shared/components/ui/ThemedText';
import { useStyles } from '../../shared/hooks/useStyles';

import { createStyles } from './styles.module';

type ErrorDetailsProps = {
  error: Error;
  copyLabel: string;
  copiedLabel: string;
};

/**
 * Scrollable technical details block for `ErrorPage` with a copy button.
 */
export function ErrorDetails({ error, copyLabel, copiedLabel }: ErrorDetailsProps) {
  const styles = useStyles(createStyles);
  const [copied, setCopied] = useState(false);
  const details = [error.name ? `${error.name}: ${error.message}` : error.message, error.stack]
    .filter(Boolean)
    .join('\n\n');

  const handleCopy = () => {
    Promise.resolve(Clipboard.setStringAsync(details))
      .then(() => setCopied(true))
      .catch(() => undefined);
  };

  return (
    <View style={styles.detailsCard} testID="error-page-details">
      <ScrollView style={styles.detailsScroll} nestedScrollEnabled>
        <ThemedText type="caption" themeColor="textMuted" style={styles.detailsText}>
          {details}
        </ThemedText>
      </ScrollView>
      <Button
        label={copied ? copiedLabel : copyLabel}
        onPress={handleCopy}
        variant="secondary"
        size="sm"
      />
    </View>
  );
}
