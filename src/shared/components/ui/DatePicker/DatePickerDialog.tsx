import { Modal, Pressable, View } from 'react-native';

import { useStyles } from '@/shared/hooks';

import { Button } from '../Button';
import { DatePickerPanel } from './DatePickerPanel';
import type { DatePickerMode } from './dateValue';
import { createStyles } from './styles.module';

/** Props of {@link DatePickerDialog}. */
export type DatePickerDialogProps = {
  open: boolean;
  value: string;
  mode: DatePickerMode;
  min?: string;
  max?: string;
  locale: string;
  label?: string;
  labels: {
    close: string;
    clear: string;
    done: string;
    previousYear: string;
    nextYear: string;
  };
  onChange: (value: string) => void;
  onClose: () => void;
};

/**
 * Modal of the `DatePicker`. The backdrop is a full-screen `Pressable`
 * sibling placed under the panel, never its parent: a `Pressable` is a
 * single accessibility element, so wrapping the panel in one would make
 * VoiceOver read the whole dialog as one "close" button and TalkBack skip
 * the calendar, time columns and actions. Same layout as `ModalSheet`.
 *
 * @returns The modal, mounted only while `open`.
 */
export function DatePickerDialog({
  open,
  value,
  mode,
  min,
  max,
  locale,
  label,
  labels,
  onChange,
  onClose,
}: DatePickerDialogProps) {
  const styles = useStyles(createStyles);

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          role="button"
          accessibilityLabel={labels.close}
          style={styles.scrim}
          onPress={onClose}
        />
        <View role="dialog" accessibilityLabel={label} style={styles.panel}>
          <DatePickerPanel
            value={value}
            mode={mode}
            min={min}
            max={max}
            locale={locale}
            labels={labels}
            onChange={onChange}
            onCommit={onClose}
          />
          <View style={styles.actions}>
            <Button
              size="sm"
              variant="ghost"
              label={labels.clear}
              onPress={() => onChange('')}
            />
            <Button size="sm" label={labels.done} onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
