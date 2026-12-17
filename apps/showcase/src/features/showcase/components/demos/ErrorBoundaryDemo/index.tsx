import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { ErrorBoundary, useErrorHandler } from 'tempest-react-native-sdk/error-boundary';
import { Button, ErrorState, ThemedText } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('error-boundary')!;

function RenderCrash(): never {
  throw new Error('Falha durante o render');
}

function AsyncCrash() {
  const throwError = useErrorHandler();
  return (
    <Button
      label="Falhar de forma assíncrona"
      variant="secondary"
      onPress={() => {
        setTimeout(() => throwError(new Error('Falha numa requisição')), 300);
      }}
    />
  );
}

export function ErrorBoundaryDemo() {
  const styles = useStyles(createStyles);
  const [crash, setCrash] = useState(false);
  const [resetKey, setResetKey] = useState(0);

  return (
    <PlaygroundFrame item={ITEM}>
      <View style={styles.stack}>
        <ErrorBoundary
          resetKeys={[resetKey]}
          fallback={({ error, reset }) => (
            <ErrorState
              description={error.message}
              onRetry={() => {
                setCrash(false);
                reset();
              }}
            />
          )}>
          <View style={styles.box}>
            <ThemedText>Conteúdo protegido pelo ErrorBoundary.</ThemedText>
            {crash ? <RenderCrash /> : null}
            <Button label="Quebrar no render" onPress={() => setCrash(true)} />
            <AsyncCrash />
          </View>
        </ErrorBoundary>
        <Button
          label="Resetar via resetKeys"
          variant="ghost"
          onPress={() => {
            setCrash(false);
            setResetKey((key) => key + 1);
          }}
        />
      </View>
    </PlaygroundFrame>
  );
}
