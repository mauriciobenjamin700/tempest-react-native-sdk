import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  Button,
  Divider,
  RangeSlider,
  type RangeValue,
  Slider,
  StepperInput,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('sliders')!;

const BRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
});

/**
 * Showcase of the numeric inputs ported from the web SDK: a stepped
 * `Slider` with a formatted badge, a price `RangeSlider` and `StepperInput`
 * in its three sizes. Global controls disable them all at once or show the
 * `error` state (with `required` on the range).
 *
 * @returns The playground for the `sliders` registry entry.
 */
export function SlidersDemo() {
  const styles = useStyles(createStyles);
  const [disabled, setDisabled] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [volume, setVolume] = useState(40);
  const [price, setPrice] = useState<RangeValue>([200, 800]);
  const [qty, setQty] = useState(1);

  const controls = (
    <View style={styles.controlsRow}>
      <Button
        size="sm"
        variant={disabled ? 'primary' : 'secondary'}
        label={`Desabilitado: ${disabled ? 'On' : 'Off'}`}
        onPress={() => setDisabled((prev) => !prev)}
      />
      <Button
        size="sm"
        variant={hasError ? 'primary' : 'secondary'}
        label={`Erro: ${hasError ? 'On' : 'Off'}`}
        onPress={() => setHasError((prev) => !prev)}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.previewStack}>
        <View style={styles.sectionBlock}>
          <ThemedText type="smallBold">Slider</ThemedText>
          <Slider
            label="Volume"
            value={volume}
            onChange={setVolume}
            step={5}
            disabled={disabled}
            formatValue={(v) => `${v}%`}
            helperText="Arraste, toque na trilha ou use as setas."
            error={hasError ? 'Volume acima do permitido.' : undefined}
          />
        </View>
        <Divider spacing="none" />
        <View style={styles.sectionBlock}>
          <ThemedText type="smallBold">RangeSlider</ThemedText>
          <RangeSlider
            label="Preço"
            value={price}
            onChange={setPrice}
            min={0}
            max={1000}
            step={50}
            required
            error={hasError ? 'Escolha uma faixa menor.' : undefined}
            disabled={disabled}
            formatValue={([low, high]) => `${BRL.format(low)} – ${BRL.format(high)}`}
          />
        </View>
        <Divider spacing="none" />
        <View style={styles.sectionBlock}>
          <ThemedText type="smallBold">StepperInput</ThemedText>
          <StepperInput
            label="Quantidade"
            value={qty}
            onChange={setQty}
            min={1}
            max={10}
            disabled={disabled}
          />
          <View style={styles.controlsRow}>
            <StepperInput size="sm" value={qty} onChange={setQty} min={1} max={10} />
            <StepperInput
              size="lg"
              value={qty}
              onChange={setQty}
              min={1}
              max={10}
              formatValue={(v) => `${v} un.`}
            />
          </View>
        </View>
      </View>
    </PlaygroundFrame>
  );
}
