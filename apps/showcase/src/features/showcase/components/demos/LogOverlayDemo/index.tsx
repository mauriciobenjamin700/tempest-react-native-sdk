import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { LogOverlay, LogViewer, useLogEntries } from 'tempest-react-native-sdk/logger';
import { Badge, Button, ThemedText } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createDemoLogger, LONG_SPACED_LOG, LONG_UNBROKEN_LOG } from './sampleLogs';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('log-overlay')!;

/**
 * Interactive playground demonstrating `createLogBuffer`, `createBufferSink`,
 * `useLogEntries`, `LogViewer` and the floating `LogOverlay` trigger.
 */
export function LogOverlayDemo() {
  const styles = useStyles(createStyles);
  const [demo] = useState(createDemoLogger);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const entries = useLogEntries(demo.buffer);
  const errorCount = entries.filter((entry) => entry.level === 'error').length;

  async function handleCopy(text: string): Promise<boolean> {
    const lineCount = text ? text.split('\n').length : 0;
    const saved = await Clipboard.setStringAsync(text);
    if (saved === false) return false;
    setCopyFeedback(`Copiadas ${lineCount} linha(s).`);
    return true;
  }

  return (
    <PlaygroundFrame item={ITEM}>
      <View style={styles.stack}>
        <View style={styles.row}>
          <Badge label={`Registros: ${entries.length}`} variant="info" />
          <Badge
            label={`Erros: ${errorCount}`}
            variant={errorCount > 0 ? 'danger' : 'success'}
          />
        </View>

        <View style={styles.box}>
          <ThemedText type="small" themeColor="textSecondary">
            Emita eventos e abra o console pelo botão abaixo ou pelo botão flutuante LOG.
          </ThemedText>

          <View style={styles.row}>
            <Button
              label="Emitir debug"
              variant="secondary"
              size="sm"
              onPress={() => demo.http.debug('GET /items', { status: 200, ms: 42 })}
            />
            <Button
              label="Emitir info"
              variant="primary"
              size="sm"
              onPress={() => demo.auth.info('Sessão renovada', { userId: 42 })}
            />
            <Button
              label="Emitir warn"
              variant="soft"
              size="sm"
              onPress={() => demo.http.warn('Resposta lenta', { ms: 1240 })}
            />
            <Button
              label="Emitir error"
              variant="danger"
              size="sm"
              onPress={() => demo.sync.error('Falha no upload', { code: 'E_TIMEOUT', attempt: 3 })}
            />
            <Button
              label="Emitir longo"
              variant="outline"
              size="sm"
              onPress={() => {
                demo.http.info(LONG_SPACED_LOG);
                demo.sync.warn(LONG_UNBROKEN_LOG);
              }}
            />
          </View>

          <View style={styles.row}>
            <Button
              label="Abrir console"
              variant="outline"
              size="sm"
              onPress={() => setViewerOpen(true)}
            />
            <Button
              label="Limpar buffer"
              variant="ghost"
              size="sm"
              onPress={() => {
                setCopyFeedback(null);
                demo.buffer.clear();
              }}
            />
          </View>

          {copyFeedback ? (
            <ThemedText type="caption" themeColor="textMuted">
              {copyFeedback}
            </ThemedText>
          ) : null}
        </View>

        <LogViewer
          buffer={demo.buffer}
          visible={viewerOpen}
          onClose={() => setViewerOpen(false)}
          onCopy={handleCopy}
          locale="pt-BR"
          title="Logs (Showcase)"
        />
        <LogOverlay
          buffer={demo.buffer}
          onCopy={handleCopy}
          locale="pt-BR"
          buttonLabel="Abrir logs"
          title="Logs (Showcase)"
        />
      </View>
    </PlaygroundFrame>
  );
}
