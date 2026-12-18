import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  Button,
  Divider,
  Input,
  Label,
  SegmentedControl,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

type PlanPeriod = 'monthly' | 'quarterly' | 'annual';

const ITEM = findShowcaseItem('form-controls')!;

export function FormControlsDemo() {
  const [email, setEmail] = useState('dev@tempest.sdk');
  const [period, setPeriod] = useState<PlanPeriod>('monthly');
  const [required, setRequired] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const styles = useStyles(createStyles);

  const errorMessage = hasError ? 'Informe um endereço de e-mail válido.' : undefined;

  const controls = (
    <View style={styles.controlsRow}>
      <Button
        size="sm"
        variant={required ? 'primary' : 'secondary'}
        label={`Obrigatório: ${required ? 'On' : 'Off'}`}
        onPress={() => setRequired((prev) => !prev)}
      />
      <Button
        size="sm"
        variant={hasError ? 'primary' : 'secondary'}
        label={`Erro: ${hasError ? 'On' : 'Off'}`}
        onPress={() => setHasError((prev) => !prev)}
      />
      <Button
        size="sm"
        variant={disabled ? 'primary' : 'secondary'}
        label={`Desabilitado: ${disabled ? 'On' : 'Off'}`}
        onPress={() => setDisabled((prev) => !prev)}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.previewStack}>
        <Input
          label="E-mail corporativo"
          placeholder="nome@empresa.com"
          value={email}
          onChangeText={setEmail}
          required={required}
          error={errorMessage}
          helperText="Usado para notificações do workspace."
          editable={!disabled}
        />

        <Divider spacing="none" />

        <View style={styles.sectionBlock}>
          <Label
            required={required}
            disabled={disabled}
            error={hasError ? 'Selecione um ciclo ativo.' : undefined}
            helperText="Preferência de ciclo de faturamento.">
            Periodicidade
          </Label>
          <SegmentedControl
            value={period}
            onChange={setPeriod}
            disabled={disabled}
            options={[
              { value: 'monthly', label: 'Mensal' },
              { value: 'quarterly', label: 'Trimestral' },
              { value: 'annual', label: 'Anual' },
            ]}
          />
          <ThemedText type="caption" themeColor="textMuted">
            Selecionado: {period}
          </ThemedText>
        </View>
      </View>
    </PlaygroundFrame>
  );
}
