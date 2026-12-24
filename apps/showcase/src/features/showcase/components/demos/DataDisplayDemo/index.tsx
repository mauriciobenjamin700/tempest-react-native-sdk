import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  Accordion,
  Badge,
  Button,
  Money,
  RatingStars,
  type RatingSize,
  RelativeTime,
  SectionHeader,
  SegmentedControl,
  Stat,
  ThemedText,
  TruncateText,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('data-display')!;

const LONG_TEXT =
  'TruncateText limita o texto a um número de linhas com reticências. Com expandable, um botão "Ver mais" revela o conteúdo completo e informa o estado expandido para leitores de tela, tanto no Android e iOS quanto na web.';

const FAQ = [
  { id: 'a', title: 'Como funciona o modo single?', body: 'Abrir um item fecha o outro.' },
  { id: 'b', title: 'E o modo multiple?', body: 'Vários itens podem ficar abertos.' },
  { id: 'c', title: 'Item desabilitado', body: 'Nunca abre.', disabled: true },
];

/** Showcase for the data display batch: Stat, Money, RelativeTime, RatingStars, TruncateText, Accordion and SectionHeader. */
export function DataDisplayDemo() {
  const styles = useStyles(createStyles);
  const [rating, setRating] = useState(3);
  const [ratingSize, setRatingSize] = useState<RatingSize>('md');
  const [multiple, setMultiple] = useState(false);
  const [openIds, setOpenIds] = useState<string[]>(['a']);
  const [createdAt] = useState(() => Date.now() - 90_000);

  const controls = (
    <View style={styles.controlGroup}>
      <ThemedText type="caption" themeColor="textMuted">
        Tamanho das estrelas
      </ThemedText>
      <SegmentedControl
        value={ratingSize}
        onChange={setRatingSize}
        options={[
          { value: 'sm', label: 'SM' },
          { value: 'md', label: 'MD' },
          { value: 'lg', label: 'LG' },
        ]}
      />
      <Button
        label={multiple ? 'Accordion: multiple' : 'Accordion: single'}
        variant="secondary"
        size="sm"
        onPress={() => {
          setMultiple((value) => !value);
          setOpenIds([]);
        }}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <SectionHeader
          eyebrow="Dashboard"
          title="Resumo do mês"
          description="SectionHeader com eyebrow, descrição e ações."
          actions={<Badge label="Ao vivo" variant="success" />}
        />

        <View style={styles.statRow}>
          <Stat
            style={styles.stat}
            label="Receita"
            value={<Money cents={1234500} style={styles.statValue} />}
            delta="+12,4%"
            hint="vs. mês anterior"
          />
          <Stat
            style={styles.stat}
            label="Faltas"
            value="7,5%"
            delta="+1,2 p.p."
            higherIsBetter={false}
          />
        </View>

        <View style={styles.row}>
          <ThemedText type="small" themeColor="textSecondary">
            Pedido criado
          </ThemedText>
          <RelativeTime date={createdAt} updateEvery={15_000} />
          <Money cents={500} currency="USD" locale="en-US" />
        </View>

        <View style={styles.row}>
          <RatingStars value={rating} onChange={setRating} size={ratingSize} />
          <ThemedText type="caption" themeColor="textMuted">
            {rating}/5
          </ThemedText>
          <RatingStars value={4} readonly size={ratingSize} label="Avaliação média" />
        </View>

        <TruncateText lines={2} expandable>
          {LONG_TEXT}
        </TruncateText>

        <Accordion
          multiple={multiple}
          value={openIds}
          onChange={setOpenIds}
          items={FAQ.map(({ id, title, body, disabled }) => ({
            id,
            title,
            disabled,
            children: <ThemedText type="small">{body}</ThemedText>,
          }))}
        />
      </View>
    </PlaygroundFrame>
  );
}
