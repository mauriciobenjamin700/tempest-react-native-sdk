import { Modal, Platform, ScrollView, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';

import { Button } from '../Button';
import { OverlayBackdrop } from '../internal/OverlayBackdrop';
import { useOverlayInsets } from '../internal/useOverlayInsets';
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
    clear: string;
    done: string;
    previousYear: string;
    nextYear: string;
  };
  onChange: (value: string) => void;
  onClose: () => void;
};

/**
 * Modal of the `DatePicker`. Uses `OverlayBackdrop` as a sibling under the
 * panel so screen readers do not treat the whole dialog as one close button
 * and web focus cannot land on the backdrop. The picker body sits inside a
 * `ScrollView` so "Limpar" and "Concluir" remain visible on small or
 * landscape screens.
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
  const theme = useTheme();
  const insets = useOverlayInsets();
  const isWeb = Platform.OS === 'web';
  const webModalAria: Record<string, string> =
    isWeb && label ? { 'aria-label': label } : {};
  const insetPadding = {
    paddingTop: theme.spacing.lg + insets.top,
    paddingBottom: theme.spacing.lg + insets.bottom,
    paddingLeft: theme.spacing.lg + insets.left,
    paddingRight: theme.spacing.lg + insets.right,
  };

  return (
    <Modal
      visible={open}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
      {...webModalAria}>
      <View style={[styles.backdrop, insetPadding]}>
        <OverlayBackdrop
          testID="datepicker-backdrop"
          style={styles.scrim}
          onPress={onClose}
        />
        <View
          role={isWeb ? undefined : 'dialog'}
          accessibilityLabel={isWeb ? undefined : label}
          onAccessibilityEscape={isWeb ? undefined : onClose}
          style={styles.panel}>
          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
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
          </ScrollView>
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
