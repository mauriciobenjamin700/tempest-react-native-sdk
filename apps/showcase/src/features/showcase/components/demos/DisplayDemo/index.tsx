import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  Avatar,
  type AvatarSize,
  Badge,
  Divider,
  EmptyState,
  ExternalLink,
  SegmentedControl,
  ThemedText,
  ThemedView,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('display')!;

export function DisplayDemo() {
  const [avatarSize, setAvatarSize] = useState<AvatarSize>('md');
  const [emptyActions, setEmptyActions] = useState(0);
  const styles = useStyles(createStyles);

  const controls = (
    <View style={styles.controlGroup}>
      <ThemedText type="caption" themeColor="textMuted">
        Tamanho do Avatar
      </ThemedText>
      <SegmentedControl
        value={avatarSize}
        onChange={setAvatarSize}
        options={[
          { value: 'sm', label: 'SM' },
          { value: 'md', label: 'MD' },
          { value: 'lg', label: 'LG' },
        ]}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <View style={styles.avatarRow}>
          <View style={styles.avatarItem}>
            <Avatar name="Hermeson Silva" size={avatarSize} />
            <ThemedText type="caption" themeColor="textMuted">
              2 iniciais
            </ThemedText>
          </View>
          <View style={styles.avatarItem}>
            <Avatar name="Tempest" size={avatarSize} />
            <ThemedText type="caption" themeColor="textMuted">
              1 inicial
            </ThemedText>
          </View>
          <View style={styles.avatarItem}>
            <Avatar size={avatarSize} />
            <ThemedText type="caption" themeColor="textMuted">
              Fallback
            </ThemedText>
          </View>
        </View>

        <View style={styles.surfaceRow}>
          <ThemedView type="surface" style={styles.surfaceChip}>
            <ThemedText type="caption">surface</ThemedText>
          </ThemedView>
          <ThemedView type="surfaceSubtle" style={styles.surfaceChip}>
            <ThemedText type="caption">surfaceSubtle</ThemedText>
          </ThemedView>
          <ThemedView type="accentTint" style={styles.surfaceChip}>
            <ThemedText type="caption" themeColor="accent">
              accentTint
            </ThemedText>
          </ThemedView>
        </View>

        <View style={styles.linkRow}>
          <ThemedText type="small" themeColor="textSecondary">
            Documentação oficial:
          </ThemedText>
          <ExternalLink href="https://docs.expo.dev">
            <ThemedText type="linkPrimary">docs.expo.dev</ThemedText>
          </ExternalLink>
        </View>

        <Divider spacing="none" />

        <EmptyState
          icon={<Badge label={`Ações: ${emptyActions}`} tone="accent" />}
          title="Nenhum registro encontrado"
          description="Use EmptyState para orientar o próximo passo em listas vazias."
          actionLabel="Criar primeiro item"
          onAction={() => setEmptyActions((c) => c + 1)}
        />
      </View>
    </PlaygroundFrame>
  );
}
