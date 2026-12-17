import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { BottomSheet } from 'tempest-react-native-sdk/animated';
import { ListTile } from 'tempest-react-native-sdk/ui';
import { Badge, Button, Divider, ThemedText } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const DENSITY_OPTIONS = [
  { id: 'compact', title: 'Compacto', subtitle: 'Mais densidade de informação' },
  { id: 'comfortable', title: 'Confortável', subtitle: 'Equilíbrio padrão do SDK' },
  { id: 'spacious', title: 'Espaçoso', subtitle: 'Foco em leitura e toque amplo' },
  { id: 'accessible', title: 'Acessível', subtitle: 'Alvos de toque expandidos' },
];

const ITEM = findShowcaseItem('bottom-sheet')!;

export function BottomSheetDemo() {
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
          <Button label="Abrir BottomSheet" onPress={openSheet} />
        </View>
      </View>

      <BottomSheet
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
              <ListTile
                title={option.title}
                subtitle={option.subtitle}
                value={draft === option.id ? 'Ativo' : undefined}
                onPress={() => setDraft(option.id)}
              />
              {index < DENSITY_OPTIONS.length - 1 ? <Divider spacing="none" /> : null}
            </View>
          ))}
        </View>
      </BottomSheet>
    </PlaygroundFrame>
  );
}
