import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { Radio, RadioGroup, Switch, ThemedText } from 'tempest-react-native-sdk/ui';

import { createStyles } from './styles.module';

/** Props of {@link RadioSwitchSection}. */
export type RadioSwitchSectionProps = {
  /** Disables every control of the section. */
  disabled: boolean;
};

/**
 * Radio and Switch block: a controlled RadioGroup with descriptions, an
 * uncontrolled horizontal group, and controlled/uncontrolled switches.
 *
 * @param props - {@link RadioSwitchSectionProps}.
 * @returns The section.
 */
export function RadioSwitchSection({ disabled }: RadioSwitchSectionProps) {
  const styles = useStyles(createStyles);
  const [plan, setPlan] = useState('pro');
  const [notify, setNotify] = useState(true);

  return (
    <View style={styles.previewStack}>
      <View style={styles.sectionBlock}>
        <ThemedText type="smallBold">RadioGroup</ThemedText>
        <RadioGroup
          value={plan}
          onChange={setPlan}
          disabled={disabled}
          accessibilityLabel="Plano">
          <Radio value="free" label="Gratuito" description="Até 3 projetos." />
          <Radio value="pro" label="Pro" description="Projetos ilimitados." />
          <Radio value="team" label="Equipe" description="SSO e auditoria." />
        </RadioGroup>
        <ThemedText type="caption" themeColor="textMuted">
          Selecionado: {plan}
        </ThemedText>
        <RadioGroup horizontal defaultValue="pix" disabled={disabled}>
          <Radio value="pix" label="Pix" />
          <Radio value="card" label="Cartão" />
          <Radio value="boleto" label="Boleto" />
        </RadioGroup>
      </View>
      <View style={styles.sectionBlock}>
        <ThemedText type="smallBold">Switch</ThemedText>
        <Switch
          label={`Notificações: ${notify ? 'ligadas' : 'desligadas'}`}
          checked={notify}
          onChange={setNotify}
          disabled={disabled}
        />
        <Switch label="Modo avião (não controlado)" disabled={disabled} />
      </View>
    </View>
  );
}
