import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  type PermissionDriver,
  type PermissionKind,
  type RawPermissionResponse,
  usePermissionPrompt,
} from 'tempest-react-native-sdk/screens';
import { Badge, Button, ModalsProvider, SegmentedControl, ThemedText } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('permission-prompt')!;

type SimulatedState = 'undetermined' | 'blocked' | 'granted';
type Presentation = 'sheet' | 'dialog';

const SIMULATED: Record<SimulatedState, RawPermissionResponse> = {
  undetermined: { status: 'undetermined', canAskAgain: true },
  blocked: { status: 'denied', canAskAgain: false },
  granted: { status: 'granted', granted: true, canAskAgain: true },
};

/**
 * A driver that answers from the selected simulated state, so the prompt runs
 * in the browser and in Expo Go without the native permission modules; the
 * system dialog is replaced by an immediate "granted".
 *
 * @param state The simulated status before the prompt.
 * @returns The driver.
 */
function simulatedDriver(state: SimulatedState): PermissionDriver {
  return {
    get: async () => SIMULATED[state],
    request: async () => SIMULATED.granted,
  };
}

function PermissionPromptStage() {
  const styles = useStyles(createStyles);
  const { ask } = usePermissionPrompt();
  const [state, setState] = useState<SimulatedState>('undetermined');
  const [presentation, setPresentation] = useState<Presentation>('sheet');
  const [last, setLast] = useState('nenhum');

  const run = async (kind: PermissionKind): Promise<void> => {
    try {
      const status = await ask(kind, { presentation, driver: simulatedDriver(state) });
      setLast(`${kind}: ${status}`);
    } catch (error) {
      setLast(`${kind}: erro ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  return (
    <View style={styles.stage}>
      <ThemedText type="small" themeColor="textSecondary">
        Estado simulado antes do pré-pedido (o driver da demo substitui o módulo nativo):
      </ThemedText>
      <SegmentedControl<SimulatedState>
        aria-label="Estado simulado"
        value={state}
        onChange={setState}
        options={[
          { value: 'undetermined', label: 'Nunca pedida' },
          { value: 'blocked', label: 'Bloqueada' },
          { value: 'granted', label: 'Concedida' },
        ]}
      />
      <SegmentedControl<Presentation>
        aria-label="Apresentação"
        value={presentation}
        onChange={setPresentation}
        options={[
          { value: 'sheet', label: 'sheet' },
          { value: 'dialog', label: 'dialog' },
        ]}
      />
      <View style={styles.row}>
        <Button label="Câmera" onPress={() => void run('camera')} />
        <Button label="Localização" variant="secondary" onPress={() => void run('location')} />
        <Button label="Notificações" variant="secondary" onPress={() => void run('notifications')} />
      </View>
      <View style={styles.row}>
        <ThemedText type="small" themeColor="textSecondary">
          Último resultado:
        </ThemedText>
        <Badge label={last} variant="primary" />
      </View>
    </View>
  );
}

/** Showcase of `PermissionPrompt` / `usePermissionPrompt` with a simulated driver. */
export function PermissionPromptDemo() {
  return (
    <PlaygroundFrame item={ITEM}>
      <ModalsProvider>
        <PermissionPromptStage />
      </ModalsProvider>
    </PlaygroundFrame>
  );
}
