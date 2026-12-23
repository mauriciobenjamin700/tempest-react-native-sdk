import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  Avatar,
  type AvatarSize,
  Badge,
  Button,
  Divider,
  EmptyState,
  ExternalLink,
  Icon,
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
        aria-label="Tamanho do Avatar"
        value={avatarSize}
        onChange={setAvatarSize}
        options={[
          { value: 'xs', label: 'XS' },
          { value: 'sm', label: 'SM' },
          { value: 'md', label: 'MD' },
          { value: 'lg', label: 'LG' },
          { value: 'xl', label: 'XL' },
        ]}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <View style={styles.avatarRow}>
          <View style={styles.avatarItem}>
            <Avatar name="Hermeson Silva" size={avatarSize} status="online" />
            <ThemedText type="caption" themeColor="textMuted">
              2 iniciais
            </ThemedText>
          </View>
          <View style={styles.avatarItem}>
            <Avatar
              name="Tempest"
              size={avatarSize}
              status="busy"
              onPress={() => setEmptyActions((c) => c + 1)}
            />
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

        <Divider label="ou" />
        <View style={styles.linkRow}>
          <ThemedText type="small">Editar</ThemedText>
          <Divider orientation="vertical" spacing="sm" variant="dashed" />
          <ThemedText type="small">Excluir</ThemedText>
        </View>
        <Divider variant="dashed" label="EmptyState" align="start" spacing="none" />

        <EmptyState
          icon={<Icon name="inbox" size={28} />}
          title="Nenhum registro encontrado"
          description="Use EmptyState para orientar o próximo passo em listas vazias."
          action={
            <View style={styles.emptyAction}>
              <Button label="Criar primeiro item" onPress={() => setEmptyActions((c) => c + 1)} />
              <Badge label={`Ações: ${emptyActions}`} variant="primary" />
            </View>
          }
        />
      </View>
    </PlaygroundFrame>
  );
}
