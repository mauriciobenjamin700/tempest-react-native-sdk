import { useState } from 'react';

import { ConfirmDialog } from '../ConfirmDialog';
import { Modal } from '../Modal';
import type { ConfirmModalOptions, OpenModalOptions } from './context';

/** One entry of the provider's stack. */
export type StackEntry =
  | { kind: 'content'; id: string; options: OpenModalOptions }
  | { kind: 'confirm'; id: string; options: ConfirmModalOptions };

type StackedProps<K extends StackEntry['kind']> = {
  entry: Extract<StackEntry, { kind: K }>;
  close: (id: string) => void;
};

/**
 * A content modal pushed with `open`. Closing it by the user (button,
 * backdrop, `Escape`, back button) calls `options.onClose` and pops it.
 */
export function StackedContentModal({ entry, close }: StackedProps<'content'>) {
  const { options, id } = entry;
  return (
    <Modal
      open
      onClose={() => {
        options.onClose?.();
        close(id);
      }}
      title={options.title}
      size={options.size}
      closeOnBackdrop={options.closeOnBackdrop}
      closeOnEsc={options.closeOnEsc}
      hideCloseButton={options.hideCloseButton}>
      {options.children}
    </Modal>
  );
}

/**
 * A confirmation pushed with `confirm`. An async `onConfirm` keeps the
 * dialog in its loading lock until the promise settles; the dialog is
 * popped afterwards whether it resolved or rejected, like the web SDK.
 */
export function StackedConfirmModal({ entry, close }: StackedProps<'confirm'>) {
  const { options, id } = entry;
  const [loading, setLoading] = useState(false);

  const handleConfirm = async (): Promise<void> => {
    try {
      setLoading(true);
      await options.onConfirm?.();
    } finally {
      setLoading(false);
      close(id);
    }
  };

  return (
    <ConfirmDialog
      open
      title={options.title ?? ''}
      description={options.message}
      confirmLabel={options.confirmLabel}
      cancelLabel={options.cancelLabel}
      variant={options.danger ? 'danger' : 'primary'}
      hideCancel={options.hideCancel}
      loading={loading}
      onConfirm={handleConfirm}
      onCancel={() => {
        options.onCancel?.();
        close(id);
      }}
    />
  );
}
