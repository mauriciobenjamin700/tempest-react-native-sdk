import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { APP_NAME } from '@/core/constants/app';
import { FeaturePreviewCard } from '@/features/home/components/FeaturePreviewCard';
import type { FeatureSlotItem } from '@/features/home/types';
import { ScreenLayout } from '@/layouts';
import {
  Badge,
  Button,
  Card,
  Collapsible,
  Divider,
  ExternalLink,
  Input,
  ThemedText,
} from '@/shared/components';
import { useTheme } from '@/shared/hooks';

import { createStyles } from './styles.module';

const FEATURE_SLOTS: FeatureSlotItem[] = [
  {
    id: 'drive',
    title: 'Drive',
    subtitle: 'src/features/drive/ — arquivos e pastas locais',
    badgeLabel: 'Slot pronto',
    badgeTone: 'accent',
    icon: { ios: 'folder', android: 'folder', web: 'folder' },
  },
  {
    id: 'notes',
    title: 'Notas',
    subtitle: 'src/features/notes/ — páginas e blocos estilo Notion',
    badgeLabel: 'Slot pronto',
    badgeTone: 'neutral',
    icon: { ios: 'doc.text', android: 'description', web: 'description' },
  },
  {
    id: 'peers',
    title: 'Peers P2P',
    subtitle: 'src/features/peers/ — dispositivos e sync self-hosted',
    badgeLabel: 'Slot pronto',
    badgeTone: 'success',
    icon: { ios: 'network', android: 'hub', web: 'hub' },
  },
];

export function HomeScreen() {
  const [previewQuery, setPreviewQuery] = useState('');
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <ScreenLayout>
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <Badge label="Visual Foundation" tone="accent" />
          <Badge label={theme.mode === 'dark' ? 'Dark' : 'Light'} tone="neutral" />
        </View>

        <ThemedText type="title">{APP_NAME}</ThemedText>
        <ThemedText type="default" themeColor="textSecondary">
          Base modular por features com Design System nativo e componentes isolados em index.tsx +
          styles.module.ts.
        </ThemedText>
      </View>

      <Input
        value={previewQuery}
        onChangeText={setPreviewQuery}
        placeholder="Preview visual de busca (sem lógica de negócio)..."
        leftSlot={
          <SymbolView
            name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
            size={16}
            tintColor={theme.colors.textMuted}
          />
        }
      />

      <View style={styles.section}>
        <ThemedText type="heading">Módulos do SDK</ThemedText>
        <View style={styles.cardStack}>
          {FEATURE_SLOTS.map((item) => (
            <FeaturePreviewCard key={item.id} item={item} />
          ))}
        </View>
      </View>

      <Divider />

      <Card variant="outlined" padding="lg">
        <View style={styles.section}>
          <ThemedText type="heading">Primitivos visuais</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Botões, cards, inputs, badges e componentes migrados prontos para compor as próximas
            features.
          </ThemedText>

          <View style={styles.buttonRow}>
            <Button label="Primário" variant="primary" size="sm" onPress={() => {}} />
            <Button label="Secundário" variant="secondary" size="sm" onPress={() => {}} />
            <Button label="Ghost" variant="ghost" size="sm" onPress={() => {}} />
            <Button label="Desabilitado" variant="secondary" size="sm" disabled />
          </View>

          <Collapsible title="Arquitetura de pastas adotada">
            <View style={styles.collapsibleBody}>
              <ThemedText type="small" themeColor="textSecondary">
                Rotas finas em <ThemedText type="code">src/app/</ThemedText>, módulos de domínio em{' '}
                <ThemedText type="code">src/features/</ThemedText> e UI compartilhada em{' '}
                <ThemedText type="code">src/shared/components/</ThemedText>.
              </ThemedText>
              <ExternalLink href="https://docs.expo.dev/router/introduction/">
                <ThemedText type="linkPrimary">Expo Router Docs</ThemedText>
              </ExternalLink>
            </View>
          </Collapsible>
        </View>
      </Card>
    </ScreenLayout>
  );
}
