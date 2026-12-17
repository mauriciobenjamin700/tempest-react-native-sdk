import { Pressable, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { createStyles } from './styles.module';
import { TransferArrow, type TransferArrowDirection } from './TransferArrow';
import type { TransferStrings } from './transferState';

/** One move button: arrow, accessible name, enabled state and action. */
type Control = {
  direction: TransferArrowDirection;
  label: string;
  enabled: boolean;
  onPress: () => void;
};

/** Props of the internal {@link TransferControls}. */
export type TransferControlsProps = {
  strings: TransferStrings;
  canAllToTarget: boolean;
  canToTarget: boolean;
  canToSource: boolean;
  canAllToSource: boolean;
  onAllToTarget: () => void;
  onToTarget: () => void;
  onToSource: () => void;
  onAllToSource: () => void;
};

/** The four move buttons between the stacked panes. */
export function TransferControls(props: TransferControlsProps) {
  const styles = useStyles(createStyles);
  const { strings } = props;
  const controls: Control[] = [
    { direction: 'allToTarget', label: strings.allToTarget, enabled: props.canAllToTarget, onPress: props.onAllToTarget },
    { direction: 'toTarget', label: strings.toTarget, enabled: props.canToTarget, onPress: props.onToTarget },
    { direction: 'toSource', label: strings.toSource, enabled: props.canToSource, onPress: props.onToSource },
    { direction: 'allToSource', label: strings.allToSource, enabled: props.canAllToSource, onPress: props.onAllToSource },
  ];

  return (
    <View style={styles.controls}>
      {controls.map((control) => (
        <Pressable
          key={control.label}
          accessibilityRole="button"
          accessibilityLabel={control.label}
          accessibilityState={{ disabled: !control.enabled }}
          disabled={!control.enabled}
          onPress={control.onPress}
          style={({ pressed }) => [
            styles.control,
            pressed && styles.controlPressed,
            !control.enabled && styles.controlDisabled,
          ]}>
          <TransferArrow direction={control.direction} />
        </Pressable>
      ))}
    </View>
  );
}
