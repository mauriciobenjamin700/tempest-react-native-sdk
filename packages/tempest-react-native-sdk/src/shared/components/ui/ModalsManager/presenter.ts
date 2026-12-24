import { createContext, type ReactNode } from 'react';

/**
 * Renders one custom entry of the `ModalsProvider` stack. The element must
 * be an overlay built on the SDK's `OverlayWindow` (`Modal`, `Drawer`), so it
 * presents inside the window of the entry below it on iOS.
 */
export type ModalRenderer = (close: () => void) => ReactNode;

/**
 * Internal side of `ModalsProvider` for SDK overlays that are not a plain
 * content modal or a confirm, such as `usePermissionPrompt`. Kept off the
 * public `ModalsApi`, which mirrors the web SDK.
 */
export type ModalsPresenter = {
  /** Push a custom entry. Returns its stack id. */
  present: (render: ModalRenderer) => string;
  /** Remove the entry with the given id. */
  close: (id: string) => void;
  /**
   * Promises shared by every caller under this provider, keyed by the caller
   * (e.g. `permission:camera`), so concurrent asks reuse one entry.
   */
  shared: Map<string, Promise<unknown>>;
};

/** Context carrying the {@link ModalsPresenter}; `null` outside a `ModalsProvider`. */
export const ModalsPresenterContext = createContext<ModalsPresenter | null>(null);
