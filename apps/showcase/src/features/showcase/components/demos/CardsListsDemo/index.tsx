import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { ListTile } from 'tempest-react-native-sdk/ui';
import {
  Badge,
  Button,
  Card,
  type CardVariant,
  Collapsible,
  Divider,
  ListSection,
  SegmentedControl,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('cards-lists')!;

export function CardsListsDemo() {
  const [cardVariant, setCardVariant] = useState<CardVariant>('outlined');
  const [lastRowPressed, setLastRowPressed] = useState('Nenhuma linha selecionada');
  const styles = useStyles(createStyles);

  const controls = (
    <View style={styles.controlGroup}>
      <ThemedText type="caption" themeColor="textMuted">
        Variante do Card
      </ThemedText>
      <SegmentedControl
        value={cardVariant}
        onChange={setCardVariant}
        options={[
          { value: 'elevated', label: 'Elevated' },
          { value: 'subtle', label: 'Subtle' },
          { value: 'outlined', label: 'Outlined' },
        ]}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <Card variant={cardVariant} padding="md">
          <View style={styles.cardHeader}>
            <ThemedText type="smallBold">Superfície Card ({cardVariant})</ThemedText>
            <Badge variant="primary">Design System</Badge>
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            Agrupa conteúdos com bordas semânticas e elevação padronizada.
          </ThemedText>
        </Card>

        <Card
          variant={cardVariant}
          title="Pedidos recentes"
          actions={<Button label="Ver todos" variant="ghost" size="sm" />}
          footer={<Button label="Novo pedido" size="sm" />}>
          <ThemedText type="small" themeColor="textSecondary">
            Com title, actions e footer o padding vai para cada seção.
          </ThemedText>
        </Card>

        <ListSection title="Configurações rápidas" footer={lastRowPressed}>
          <ListTile
            title="Armazenamento local"
            subtitle="AsyncStorage com fallback seguro"
            value="Ativo"
            showChevron
            onPress={() => setLastRowPressed('Selecionado: Armazenamento local')}
          />
          <Divider spacing="none" />
          <ListTile
            title="Modo offline"
            subtitle="Sincronização automática"
            value="Beta"
            showChevron
            onPress={() => setLastRowPressed('Selecionado: Modo offline')}
          />
        </ListSection>

        <Collapsible title="Detalhes de acessibilidade">
          <ThemedText type="small" themeColor="textSecondary">
            ListTile e Collapsible expõem accessibilityRole e accessibilityState
            compatíveis com VoiceOver, TalkBack e Web.
          </ThemedText>
        </Collapsible>
      </View>
    </PlaygroundFrame>
  );
}
