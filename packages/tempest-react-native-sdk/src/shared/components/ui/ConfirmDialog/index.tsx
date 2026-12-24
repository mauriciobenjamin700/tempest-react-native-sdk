import type { ReactNode } from 'react';

import { CONFIRM_DIALOG_MESSAGES } from '../../../../services/i18n/messages/confirmDialog';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { Button } from '../Button';
import { Modal } from '../Modal';

/**
 * Props of {@link ConfirmDialog}. Same API as the web SDK `ConfirmDialogProps`.
 *
 * Platform divergences: the extra `locale` prop (also handed to the inner
 * `Modal`), and `hideCancel` cannot move focus to the confirm button on native, where
 * there is no programmatic initial focus; the screen reader starts at the
 * dialog heading instead.
 */
export type ConfirmDialogProps = {
  open: boolean;
  /** Question asked. Text content is wrapped in a `Text`. */
  title: ReactNode;
  /** Detail under the title, rendered as the Modal body (text is wrapped in a `Text`). */
  description?: ReactNode;
  /** Wins over the catalog. Default: `tempest.confirmDialog.confirm` ("Confirmar" / "Confirm"). */
  confirmLabel?: string;
  /** Wins over the catalog. Default: `tempest.confirmDialog.cancel` ("Cancelar" / "Cancel"). */
  cancelLabel?: string;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Confirm button variant: `"danger"` is the {@link Button} `danger` variant. Default `"primary"`. */
  variant?: 'primary' | 'danger';
  /** Decorative icon before the confirm label (the button's `leftIcon`). */
  confirmIcon?: ReactNode;
  /**
   * The confirmation is in flight: the confirm button's `loading` state, Cancel
   * disabled, close button hidden, and neither the backdrop, `Escape` nor
   * the Android back button calls `onCancel`.
   */
  loading?: boolean;
  /** One button only, for a notice whose only answer is "OK". */
  hideCancel?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
};

/**
 * Quick confirmation prompt built on {@link Modal} (size `sm`). Use
 * `variant="danger"` for destructive actions.
 *
 * While `loading` every way out is closed, not just Cancel: cancelling
 * mid-request would tell the user "cancelled" with the request still
 * running. On Android this includes the hardware back button, which goes
 * through the same `onRequestClose` as `Escape` on web.
 *
 * @example
 * <ConfirmDialog open={open} title="Excluir item?" variant="danger" onConfirm={del} onCancel={close} />
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant = 'primary',
  confirmIcon,
  loading = false,
  hideCancel = false,
  locale,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const text = useTempestText(CONFIRM_DIALOG_MESSAGES, locale);
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      locale={locale}
      closeOnEsc={!loading}
      closeOnBackdrop={!loading}
      hideCloseButton={loading}
      footer={
        <>
          {hideCancel ? null : (
            <Button
              label={cancelLabel ?? text.t('tempest.confirmDialog.cancel')}
              variant="secondary"
              disabled={loading}
              onPress={onCancel}
            />
          )}
          <Button
            label={confirmLabel ?? text.t('tempest.confirmDialog.confirm')}
            variant={variant}
            loading={loading}
            leftIcon={confirmIcon}
            onPress={() => void onConfirm()}
          />
        </>
      }>
      {description}
    </Modal>
  );
}
