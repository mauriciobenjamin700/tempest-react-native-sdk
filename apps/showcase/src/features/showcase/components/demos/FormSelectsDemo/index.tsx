import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  Button,
  ChipInput,
  Combobox,
  MultiSelect,
  SearchBar,
  Select,
  ThemedText,
  toOptions,
  withAllOption,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('form-selects')!;

const STATUS = withAllOption(toOptions({ active: 'Ativo', paused: 'Pausado', done: 'Concluído' }));

const CITIES = toOptions({
  sp: 'São Paulo',
  rj: 'Rio de Janeiro',
  bh: 'Belo Horizonte',
  poa: 'Porto Alegre',
  rec: 'Recife',
  ssa: 'Salvador',
});

export function FormSelectsDemo() {
  const styles = useStyles(createStyles);
  const [hasError, setHasError] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [status, setStatus] = useState('all');
  const [city, setCity] = useState('');
  const [cities, setCities] = useState<string[]>(['sp']);
  const [tags, setTags] = useState<string[]>(['react-native']);
  const [query, setQuery] = useState('');

  const toggles: { label: string; on: boolean; toggle: () => void }[] = [
    { label: 'Erro', on: hasError, toggle: () => setHasError((v) => !v) },
    { label: 'Desabilitado', on: disabled, toggle: () => setDisabled((v) => !v) },
  ];

  const controls = (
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
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.previewStack}>
        <SearchBar value={query} onChange={setQuery} placeholder="Buscar pedidos..." fullWidth />
        <Select
          label="Status"
          required
          options={STATUS}
          value={status}
          onChange={setStatus}
          helperText={`Valor: ${status}`}
          error={hasError ? 'Escolha um status.' : undefined}
          disabled={disabled}
        />
        <View style={styles.block}>
          <ThemedText type="smallBold">Variante chip</ThemedText>
          <Select variant="chip" aria-label="Ordenar por" options={toOptions({ new: 'Mais novos', old: 'Mais antigos' })} />
        </View>
        <Combobox
          label="Cidade"
          required
          options={CITIES}
          value={city}
          onChange={setCity}
          helperText="Digite sem acento: “sao” encontra São Paulo."
          error={hasError ? 'Cidade obrigatória.' : undefined}
          disabled={disabled}
        />
        <MultiSelect
          label="Cidades atendidas"
          required
          options={CITIES}
          value={cities}
          onChange={setCities}
          maxItems={3}
          helperText="Até 3 cidades."
          error={hasError ? 'Escolha ao menos uma.' : undefined}
          disabled={disabled}
        />
        <ChipInput
          label="Tags"
          value={tags}
          onChange={setTags}
          helperText="Enter ou vírgula adiciona."
          error={hasError ? 'Tags inválidas.' : undefined}
          disabled={disabled}
        />
      </View>
    </PlaygroundFrame>
  );
}
