import { createContext, type ReactNode, useContext } from 'react';

import { MissingProviderError } from '../../../utils/missingProviderError';
import type { ModalSize } from '../Modal';

/** Options accepted by {@link ModalsApi.open}. */
export type OpenModalOptions = {
  /** Header title. */
  title?: ReactNode;
  /** Modal body content. */
  children: ReactNode;
  /** Dialog size. Default `md`. */
  size?: ModalSize;
  /** Allow closing by pressing the backdrop. Default `true`. */
  closeOnBackdrop?: boolean;
  /** Allow closing with `Escape` (web) or the Android back button. Default `true`. */
  closeOnEsc?: boolean;
  /** Hide the header close button. */
  hideCloseButton?: boolean;
  /** Called after the modal is removed from the stack by the user. */
  onClose?: () => void;
};

/** Options accepted by {@link ModalsApi.confirm}. */
export type ConfirmModalOptions = {
  /** Header title. */
  title?: ReactNode;
  /** Prompt message rendered in the dialog body. */
  message: ReactNode;
  /** Confirm button label. Default `Confirmar`. */
  confirmLabel?: string;
  /** Cancel button label. Default `Cancelar`. */
  cancelLabel?: string;
  /** Render the confirm button in the danger variant. */
  danger?: boolean;
  /** Informative notice: the confirm button only. Forwarded to `ConfirmDialog`'s `hideCancel`. */
  hideCancel?: boolean;
  /** Called when the user confirms. A returned promise keeps the dialog loading until it settles. */
  onConfirm?: () => void | Promise<void>;
  /** Called when the user cancels or dismisses. */
  onCancel?: () => void;
};

/** Imperative API returned by {@link useModals}. Same shape as the web SDK `ModalsApi`. */
export type ModalsApi = {
  /** Push a content modal. Returns its stack id. */
  open: (options: OpenModalOptions) => string;
  /** Push a confirmation dialog. Returns its stack id. */
  confirm: (options: ConfirmModalOptions) => string;
  /** Remove the modal with the given id. */
  close: (id: string) => void;
  /** Remove every modal from the stack. */
  closeAll: () => void;
};

/** Context carrying the {@link ModalsApi}; `null` outside a `ModalsProvider`. */
export const ModalsContext = createContext<ModalsApi | null>(null);

/**
 * Access the imperative modals API. Must be used within a `ModalsProvider`.
 *
 * @example
 * const modals = useModals();
 * modals.confirm({ message: 'Excluir item?', danger: true, onConfirm: del });
 *
 * @throws {MissingProviderError} When called outside a `ModalsProvider`.
 */
export function useModals(): ModalsApi {
  const api = useContext(ModalsContext);
  if (api === null) {
    throw new MissingProviderError('useModals', 'ModalsProvider', 'useModals must be used within a <ModalsProvider>');
  }
  return api;
}
