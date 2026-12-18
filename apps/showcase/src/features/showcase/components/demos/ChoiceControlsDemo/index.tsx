import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { Button, Divider } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { CheckboxSection } from './CheckboxSection';
import { RadioSwitchSection } from './RadioSwitchSection';
import { createStyles } from './styles.module';
import { ToggleSection } from './ToggleSection';

const ITEM = findShowcaseItem('choice-controls')!;

/**
 * Showcase of the choice controls ported from the web SDK: Checkbox (with
 * indeterminate "select all"), Radio/RadioGroup, Switch, Toggle and
 * ToggleGroup in single and multiple modes. A global control disables them
 * all at once.
 *
 * @returns The playground for the `choice-controls` registry entry.
 */
export function ChoiceControlsDemo() {
  const [disabled, setDisabled] = useState(false);
  const styles = useStyles(createStyles);

  const controls = (
    <View style={styles.controlsRow}>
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
        <CheckboxSection disabled={disabled} />
        <Divider spacing="none" />
        <RadioSwitchSection disabled={disabled} />
        <Divider spacing="none" />
        <ToggleSection disabled={disabled} />
      </View>
    </PlaygroundFrame>
  );
}
