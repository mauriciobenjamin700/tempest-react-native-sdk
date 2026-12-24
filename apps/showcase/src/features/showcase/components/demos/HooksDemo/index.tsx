import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  usePrefersReducedMotion,
  moveItem,
  useBreakpoint,
  useCounter,
  useSortable,
  useTypewriter,
} from 'tempest-react-native-sdk/hooks';
import { Badge, Button, ThemedText } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('hooks')!;
const LINE = 'Hooks do tempest-react-sdk rodando em Android, iOS e web.';

export function HooksDemo() {
  const styles = useStyles(createStyles);
  const reduced = usePrefersReducedMotion();
  const [round, setRound] = useState(0);
  const text = round % 2 === 0 ? LINE : `${LINE} De novo.`;
  const { displayedText, isComplete, skip } = useTypewriter(text, reduced ? 0 : 40);
  const [count, counter] = useCounter(0, { min: 0, max: 5 });
  const { current, width } = useBreakpoint();
  const [items, setItems] = useState(['Alfa', 'Bravo', 'Charlie']);
  const sortable = useSortable({
    itemCount: items.length,
    roleDescription: 'Item reordenável',
    onReorder: ({ from, to }) => setItems((list) => moveItem(list, from, to)),
  });

  const controls = (
    <View style={styles.row}>
      <Button size="sm" variant="secondary" label="Reiniciar texto" onPress={() => setRound((r) => r + 1)} />
      <Button size="sm" variant="ghost" label="Pular" onPress={skip} disabled={isComplete} />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <ThemedText testID="hooks-typewriter">{displayedText}</ThemedText>

        <View style={styles.row}>
          <Button size="sm" variant="secondary" label="−" onPress={counter.decrement} />
          <Badge label={`useCounter: ${count}/5`} variant="primary" />
          <Button size="sm" variant="secondary" label="+" onPress={counter.increment} />
        </View>

        <Badge label={`useBreakpoint: ${current} · ${Math.round(width)}dp`} variant="neutral" />

        <View {...sortable.getListProps()} accessibilityLabel="Prioridade" style={styles.stack}>
          {items.map((item, index) => (
            <View
              key={item}
              testID={`hooks-sort-${index}`}
              style={[styles.sortItem, sortable.activeIndex === index && styles.sortItemActive]}
              {...sortable.getItemProps(index)}
            >
              <ThemedText>{item}</ThemedText>
            </View>
          ))}
        </View>
        <ThemedText type="caption" themeColor="textMuted">
          Arraste um item ou use as ações de acessibilidade para reordenar.
        </ThemedText>
      </View>
    </PlaygroundFrame>
  );
}
