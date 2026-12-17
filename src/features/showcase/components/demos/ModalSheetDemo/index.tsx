import { useState } from 'react';
import { View } from 'react-native';

import { ModalSheet } from '@/shared/components/ModalSheet';
import {
  Badge,
  Button,
  Divider,
  ListRow,
  ThemedText,
} from '@/shared/components/ui';
import { useStyles } from '@/shared/hooks';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const DENSITY_OPTIONS = [
  { id: 'compact', title: 'Compacto', subtitle: 'Mais densidade de informação' },
  { id: 'comfortable', title: 'Confortável', subtitle: 'Equilíbrio padrão do SDK' },
  { id: 'spacious', title: 'Espaçoso', subtitle: 'Foco em leitura e toque amplo' },
  { id: 'accessible', title: 'Acessível', subtitle: 'Alvos de toque expandidos' },
];

const ITEM = findShowcaseItem('modal-sheet')!;

export function ModalSheetDemo() {
  const [visible, setVisible] = useState(false);
  const [selected, setSelected] = useState('comfortable');
  const [draft, setDraft] = useState('comfortable');
  const styles = useStyles(createStyles);

  const openSheet = () => {
    setDraft(selected);
    setVisible(true);
  };

  const applySelection = () => {
    setSelected(draft);
    setVisible(false);
  };

  return (
    <PlaygroundFrame item={ITEM}>
      <View style={styles.stage}>
        <View style={styles.row}>
          <ThemedText type="small" themeColor="textSecondary">
            Densidade selecionada:
          </ThemedText>
          <Badge label={selected} tone="accent" />
        </View>

        <View style={styles.row}>
          <Button label="Abrir ModalSheet" onPress={openSheet} />
        </View>
      </View>

      <ModalSheet
        visible={visible}
        title="Selecionar densidade"
        subtitle="Exemplo real com conteúdo rolável e rodapé fixo"
        scrollable
        onClose={() => setVisible(false)}
        footer={
          <View style={styles.footerRow}>
            <Button
              label="Cancelar"
              variant="secondary"
              size="sm"
              onPress={() => setVisible(false)}
            />
            <Button
              label="Aplicar"
              variant="primary"
              size="sm"
              onPress={applySelection}
            />
          </View>
        }>
        <View style={styles.sheetList}>
          {DENSITY_OPTIONS.map((option, index) => (
            <View key={option.id}>
              <ListRow
                title={option.title}
                subtitle={option.subtitle}
                value={draft === option.id ? 'Ativo' : undefined}
                onPress={() => setDraft(option.id)}
              />
              {index < DENSITY_OPTIONS.length - 1 ? <Divider spacing="none" /> : null}
            </View>
          ))}
        </View>
      </ModalSheet>
    </PlaygroundFrame>
  );
}
