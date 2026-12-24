import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { Badge, Button, Input } from 'tempest-react-native-sdk/ui';
import { formatCPF, formatPhoneBR, onlyDigits } from 'tempest-react-native-sdk/utils';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('masks')!;

export function MasksDemo() {
  const [cpf, setCpf] = useState(formatCPF('12345678901'));
  const [phone, setPhone] = useState(formatPhoneBR('11987654321'));
  const styles = useStyles(createStyles);

  const controls = (
    <View style={styles.controlsRow}>
      <Button
        size="sm"
        variant="secondary"
        label="Preencher exemplos"
        onPress={() => {
          setCpf(formatCPF('98765432100'));
          setPhone(formatPhoneBR('21999887766'));
        }}
      />
      <Button
        size="sm"
        variant="ghost"
        label="Limpar campos"
        onPress={() => {
          setCpf('');
          setPhone('');
        }}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <Input
          label="CPF"
          placeholder="000.000.000-00"
          keyboardType="numeric"
          value={cpf}
          onChangeText={(text) => setCpf(formatCPF(text))}
          helperText={`onlyDigits: ${onlyDigits(cpf) || '—'}`}
        />

        <Input
          label="Telefone (BR)"
          placeholder="(00) 00000-0000"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={(text) => setPhone(formatPhoneBR(text))}
          helperText={`onlyDigits: ${onlyDigits(phone) || '—'}`}
        />

        <View style={styles.metaRow}>
          <Badge label={`CPF: ${onlyDigits(cpf).length}/11`} variant="primary" />
          <Badge label={`Tel: ${onlyDigits(phone).length}/11`} variant="neutral" />
        </View>
      </View>
    </PlaygroundFrame>
  );
}
