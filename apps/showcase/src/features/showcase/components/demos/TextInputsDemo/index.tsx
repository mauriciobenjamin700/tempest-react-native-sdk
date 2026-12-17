import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  Button,
  Divider,
  ErrorText,
  PasswordInput,
  PinInput,
  type PinInputSize,
  SegmentedControl,
  Textarea,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('text-inputs')!;

const SIZE_OPTIONS: { value: PinInputSize; label: string }[] = [
  { value: 'sm', label: 'SM' },
  { value: 'md', label: 'MD' },
  { value: 'lg', label: 'LG' },
];

export function TextInputsDemo() {
  const [size, setSize] = useState<PinInputSize>('md');
  const [hasError, setHasError] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [masked, setMasked] = useState(false);
  const [notes, setNotes] = useState('');
  const [pin, setPin] = useState('');
  const [completed, setCompleted] = useState<string | null>(null);
  const styles = useStyles(createStyles);

  const toggles: { label: string; on: boolean; toggle: () => void }[] = [
    { label: 'Erro', on: hasError, toggle: () => setHasError((v) => !v) },
    {
      label: 'Desabilitado',
      on: disabled,
      toggle: () => setDisabled((v) => !v),
    },
    { label: 'Mascarado', on: masked, toggle: () => setMasked((v) => !v) },
  ];

  const controls = (
    <View style={styles.controls}>
      <SegmentedControl
        value={size}
        onChange={setSize}
        options={SIZE_OPTIONS}
      />
      <View style={styles.controlsRow}>
        {toggles.map((item) => (
          <Button
            key={item.label}
            size="sm"
            variant={item.on ? 'primary' : 'secondary'}
            label={`${item.label}: ${item.on ? 'On' : 'Off'}`}
            onPress={item.toggle}
          />
        ))}
      </View>
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.previewStack}>
        <Textarea
          label="Observações"
          placeholder="Descreva o pedido..."
          rows={3}
          value={notes}
          onChangeText={setNotes}
          helperText={`${notes.length}/200 caracteres`}
          maxLength={200}
          error={hasError ? 'Descreva o pedido.' : undefined}
          disabled={disabled}
        />
        <Divider spacing="none" />
        <PasswordInput
          label="Senha"
          required
          size={size}
          showStrength
          autoComplete="new-password"
          helperText="Mínimo de 8 caracteres."
          error={hasError ? 'Senha muito fraca.' : undefined}
          disabled={disabled}
        />
        <Divider spacing="none" />
        <View style={styles.block}>
          <PinInput
            label="Código de verificação"
            length={6}
            size={size}
            masked={masked}
            value={pin}
            onChange={(next) => {
              setPin(next);
              setCompleted(null);
            }}
            onComplete={setCompleted}
            helperText="Cole o código recebido por SMS."
            error={hasError ? 'Código inválido.' : undefined}
            disabled={disabled}
          />
          <ThemedText type="caption" themeColor="textMuted">
            {completed ? `Completo: ${completed}` : `Valor: ${pin || '—'}`}
          </ThemedText>
        </View>
        <Divider spacing="none" />
        <View style={styles.block}>
          <ThemedText type="smallBold">ErrorText</ThemedText>
          <ErrorText>
            {hasError ? 'Mensagem de erro anunciada a leitores de tela.' : ''}
          </ErrorText>
          {hasError ? null : (
            <ThemedText type="caption" themeColor="textMuted">
              Sem erro: o ErrorText não renderiza nada.
            </ThemedText>
          )}
        </View>
      </View>
    </PlaygroundFrame>
  );
}
