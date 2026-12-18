import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  AspectRatio,
  AvatarGroup,
  Button,
  Center,
  Image,
  SegmentedControl,
  Spacer,
  Tag,
  type TagSize,
  type TagVariant,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('layout-display')!;

const INITIAL_TAGS: { label: string; variant: TagVariant }[] = [
  { label: 'São Paulo', variant: 'primary' },
  { label: 'Ativo', variant: 'success' },
  { label: 'Pendente', variant: 'warning' },
  { label: 'Bloqueado', variant: 'danger' },
  { label: 'Novo', variant: 'info' },
  { label: 'Rascunho', variant: 'neutral' },
];

const PEOPLE = [
  { name: 'Ada Lovelace' },
  { name: 'Grace Hopper' },
  { name: 'Alan Turing' },
  { name: 'Edsger Dijkstra' },
  { name: 'Barbara Liskov' },
  { name: 'Donald Knuth' },
];

const RATIOS: Record<string, number> = { wide: 16 / 9, square: 1, classic: 4 / 3 };

/** Showcase demo for Tag, AvatarGroup, Spacer, Center, AspectRatio and Image. */
export function LayoutDisplayDemo() {
  const styles = useStyles(createStyles);
  const [tags, setTags] = useState(INITIAL_TAGS);
  const [tagSize, setTagSize] = useState<TagSize>('md');
  const [ratio, setRatio] = useState('wide');
  const [overflowPresses, setOverflowPresses] = useState(0);

  const controls = (
    <View style={styles.controlGroup}>
      <ThemedText type="caption" themeColor="textMuted">
        Tamanho da Tag
      </ThemedText>
      <SegmentedControl
        value={tagSize}
        onChange={setTagSize}
        options={[
          { value: 'sm', label: 'SM' },
          { value: 'md', label: 'MD' },
          { value: 'lg', label: 'LG' },
        ]}
      />
      <ThemedText type="caption" themeColor="textMuted">
        Proporção
      </ThemedText>
      <SegmentedControl
        value={ratio}
        onChange={setRatio}
        options={[
          { value: 'wide', label: '16:9' },
          { value: 'square', label: '1:1' },
          { value: 'classic', label: '4:3' },
        ]}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <View style={styles.wrapRow}>
          {tags.map((tag) => (
            <Tag
              key={tag.label}
              variant={tag.variant}
              size={tagSize}
              onRemove={() => setTags((current) => current.filter((t) => t.label !== tag.label))}>
              {tag.label}
            </Tag>
          ))}
          {tags.length === 0 ? (
            <Button label="Restaurar tags" size="sm" variant="ghost" onPress={() => setTags(INITIAL_TAGS)} />
          ) : null}
        </View>

        <View style={styles.row}>
          <AvatarGroup
            label="Participantes"
            max={3}
            size="sm"
            items={PEOPLE}
            onOverflowClick={() => setOverflowPresses((count) => count + 1)}
          />
          <ThemedText type="caption" themeColor="textMuted">
            +N pressionado: {overflowPresses}
          </ThemedText>
        </View>

        <View style={styles.row}>
          <Button label="Cancelar" size="sm" variant="secondary" />
          <Spacer />
          <Button label="Salvar" size="sm" />
        </View>

        <Center minHeight={96} style={styles.centerBox}>
          <ThemedText type="small" themeColor="textSecondary">
            Conteúdo centralizado
          </ThemedText>
        </Center>

        <AspectRatio ratio={RATIOS[ratio]} style={styles.media}>
          <Image
            src="https://invalid.tempest.local/cover.jpg"
            fallback="https://picsum.photos/seed/tempest/800/450"
            alt="Imagem de capa com fallback"
            contentFit="cover"
            style={styles.image}
          />
        </AspectRatio>
      </View>
    </PlaygroundFrame>
  );
}
