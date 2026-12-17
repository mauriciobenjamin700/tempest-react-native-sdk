import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { Reveal, type RevealVariant } from 'tempest-react-native-sdk/animated';
import {
  Button,
  ConditionalWrapper,
  Container,
  For,
  Grid,
  Hide,
  SegmentedControl,
  Show,
  Stack,
  Switch,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('layout-helpers')!;

const CELLS = ['Um', 'Dois', 'Três', 'Quatro', 'Cinco'];

/** Showcase demo for Container, Stack, Grid, Show/Hide, For, ConditionalWrapper and Reveal. */
export function LayoutHelpersDemo() {
  const styles = useStyles(createStyles);
  const [columns, setColumns] = useState('3');
  const [highlight, setHighlight] = useState(true);
  const [variant, setVariant] = useState<RevealVariant>('up');
  const [replay, setReplay] = useState(0);

  const controls = (
    <View style={styles.controlGroup}>
      <ThemedText type="caption" themeColor="textMuted">
        Colunas do Grid
      </ThemedText>
      <SegmentedControl
        value={columns}
        onChange={setColumns}
        options={[
          { value: '2', label: '2' },
          { value: '3', label: '3' },
          { value: '1fr 2fr', label: '1fr 2fr' },
        ]}
      />
      <ThemedText type="caption" themeColor="textMuted">
        Variante do Reveal
      </ThemedText>
      <SegmentedControl
        value={variant}
        onChange={setVariant}
        options={[
          { value: 'up', label: 'Up' },
          { value: 'left', label: 'Left' },
          { value: 'scale', label: 'Scale' },
          { value: 'fade', label: 'Fade' },
        ]}
      />
      <Switch
        checked={highlight}
        onChange={setHighlight}
        label="Destacar com ConditionalWrapper"
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <Container size="full" style={styles.stack}>
        <Grid columns={Number.isNaN(Number(columns)) ? columns : Number(columns)} gap={2}>
          <For each={CELLS}>
            {(cell) => (
              <View style={styles.cell}>
                <ThemedText type="small">{cell}</ThemedText>
              </View>
            )}
          </For>
        </Grid>

        <Stack direction={{ mobile: 'vertical', tablet: 'horizontal' }} gap={2}>
          <Show above="md">
            <ThemedText type="small">Janela larga (md+): Stack horizontal.</ThemedText>
          </Show>
          <Hide above="md">
            <ThemedText type="small">Janela estreita: Stack vertical.</ThemedText>
          </Hide>
          <ConditionalWrapper
            condition={highlight}
            wrapper={(children) => <View style={styles.highlight}>{children}</View>}>
            <ThemedText type="small">Conteúdo opcionalmente envolvido</ThemedText>
          </ConditionalWrapper>
        </Stack>

        <Button
          label="Repetir Reveal"
          size="sm"
          variant="secondary"
          onPress={() => setReplay((n) => n + 1)}
        />
        <View key={`${variant}-${replay}`} style={styles.stack}>
          <For each={['Primeiro', 'Segundo', 'Terceiro']}>
            {(label, index) => (
              <Reveal variant={variant} delay={index * 80} style={styles.cell}>
                <ThemedText type="small">{label}</ThemedText>
              </Reveal>
            )}
          </For>
        </View>
      </Container>
    </PlaygroundFrame>
  );
}
