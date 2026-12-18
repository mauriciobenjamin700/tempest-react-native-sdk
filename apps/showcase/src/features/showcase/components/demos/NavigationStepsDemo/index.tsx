import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  Button,
  Carousel,
  Divider,
  Pagination,
  Stepper,
  ThemedText,
  Wizard,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('navigation-steps')!;

const STEPS = [
  { label: 'Conta' },
  { label: 'Endereço', description: 'opcional' },
  { label: 'Revisão' },
];

const SLIDE_TONES = ['accentTint', 'successTint', 'warningTint'] as const;

/**
 * Showcase of the navigation and step components ported from the web SDK:
 * Stepper (horizontal/vertical, optionally pressable), a Wizard with an async
 * gate, Pagination with page sizes, and a swipeable Carousel.
 *
 * @returns The playground for the `navigation-steps` registry entry.
 */
export function NavigationStepsDemo() {
  const styles = useStyles(createStyles);
  const [vertical, setVertical] = useState(false);
  const [current, setCurrent] = useState(1);
  const [page, setPage] = useState(4);
  const [pageSize, setPageSize] = useState(25);
  const [finished, setFinished] = useState(0);

  const controls = (
    <View style={styles.controlsRow}>
      <Button
        size="sm"
        variant={vertical ? 'primary' : 'secondary'}
        label={`Vertical: ${vertical ? 'On' : 'Off'}`}
        onPress={() => setVertical((prev) => !prev)}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.previewStack}>
        <View style={styles.sectionBlock}>
          <ThemedText type="smallBold">Stepper</ThemedText>
          <Stepper
            steps={STEPS}
            current={current}
            orientation={vertical ? 'vertical' : 'horizontal'}
            onStepClick={setCurrent}
          />
        </View>
        <Divider spacing="none" />
        <View style={styles.sectionBlock}>
          <ThemedText type="smallBold">Wizard ({finished} concluídos)</ThemedText>
          <Wizard
            steps={[
              { id: 'a', label: 'Dados', content: 'Preencha seus dados.' },
              {
                id: 'b',
                label: 'Validação',
                optional: true,
                validate: () => new Promise((done) => setTimeout(() => done(true), 600)),
                content: 'Avançar valida por 600 ms.',
              },
              { id: 'c', label: 'Fim', content: 'Tudo certo!' },
            ]}
            onComplete={() => setFinished((count) => count + 1)}
          />
        </View>
        <Divider spacing="none" />
        <View style={styles.sectionBlock}>
          <ThemedText type="smallBold">Pagination</ThemedText>
          <Pagination
            page={page}
            totalPages={12}
            onPageChange={setPage}
            totalItems={12 * pageSize}
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            compactOnMobile={false}
          />
        </View>
        <Divider spacing="none" />
        <View style={styles.sectionBlock}>
          <ThemedText type="smallBold">Carousel</ThemedText>
          <Carousel loop>
            {SLIDE_TONES.map((tone, index) => (
              <View key={tone} style={[styles.slide, styles[tone]]}>
                <ThemedText type="heading">Slide {index + 1}</ThemedText>
              </View>
            ))}
          </Carousel>
        </View>
      </View>
    </PlaygroundFrame>
  );
}
