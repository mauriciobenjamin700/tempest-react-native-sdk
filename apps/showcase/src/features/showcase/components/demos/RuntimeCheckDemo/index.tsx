import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { Alert, Badge, Button, ThemedText } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import {
  checkRealLoad,
  detectEngine,
  runInstanceofChecks,
  type CheckResult,
  type EngineName,
} from './runtimeChecks';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('runtime-check')!;

/**
 * Interactive playground that checks `instanceof OrtRuntimeUnavailableError`
 * behavior on the current JS engine and optionally attempts a real ONNX load.
 */
export function RuntimeCheckDemo() {
  const styles = useStyles(createStyles);
  const [engine] = useState<EngineName>(detectEngine);
  const [results, setResults] = useState<CheckResult[]>([]);
  const [loadingReal, setLoadingReal] = useState(false);

  const passedCount = results.filter((item) => item.passed).length;

  function handleRunChecks() {
    setResults(runInstanceofChecks());
  }

  async function handleRealLoad() {
    setLoadingReal(true);
    try {
      const next = await checkRealLoad();
      setResults((prev) => [...prev.filter((item) => item.id !== next.id), next]);
    } finally {
      setLoadingReal(false);
    }
  }

  return (
    <PlaygroundFrame item={ITEM}>
      <View style={styles.stack}>
        <View style={styles.row}>
          <Badge
            label={`Motor: ${engine}`}
            variant={engine === 'Hermes' ? 'success' : 'warning'}
          />
        </View>

        <Alert
          variant="warning"
          description='No Expo Go, o ONNX não existe: o esperado é "ONNX ausente, erro reconhecido".'
        />

        <View style={styles.row}>
          <Button label="Rodar checagens" variant="primary" onPress={handleRunChecks} />
          <Button
            label="Carregar modelo de teste"
            variant="secondary"
            loading={loadingReal}
            disabled={loadingReal}
            onPress={() => {
              void handleRealLoad();
            }}
          />
        </View>

        {results.length > 0 ? (
          <View style={styles.resultsList}>
            <ThemedText type="small" themeColor="textSecondary">
              {`${passedCount} de ${results.length} passaram`}
            </ThemedText>

            {results.map((result) => (
              <View key={result.id} style={styles.resultCard}>
                <View style={styles.resultHeader}>
                  <ThemedText type="small" style={styles.resultLabel}>
                    {result.label}
                  </ThemedText>
                  <Badge
                    label={result.passed ? 'OK' : 'Falhou'}
                    variant={result.passed ? 'success' : 'danger'}
                    size="sm"
                  />
                </View>
                <ThemedText type="caption" themeColor="textMuted">
                  {result.detail}
                </ThemedText>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </PlaygroundFrame>
  );
}
