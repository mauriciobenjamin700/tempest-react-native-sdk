/**
 * The one `react-dom` export the SDK uses, for the web picker portal.
 * `react-dom` ships with react-native-web but `@types/react-dom` is not
 * installed, so the signature is declared here.
 */
declare module 'react-dom' {
  import type { ReactNode, ReactPortal } from 'react';

  export function createPortal(children: ReactNode, container: Element | DocumentFragment): ReactPortal;
}
