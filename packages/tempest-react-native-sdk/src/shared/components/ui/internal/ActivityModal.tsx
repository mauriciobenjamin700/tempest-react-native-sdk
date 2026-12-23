import { Modal, type ModalProps, StyleSheet } from 'react-native';

import { IdleActivityBoundary } from '../../../hooks/IdleActivityBoundary';

/** Props of {@link ActivityModal}: React Native's `ModalProps`. */
export type ActivityModalProps = ModalProps;

/**
 * React Native `Modal` whose content reports every touch to `useIdle`.
 *
 * On Android and iOS a `Modal` renders in its own native window, outside the
 * `IdleActivityBoundary` that `TempestProvider` puts at the app root, so a
 * user typing in a dialog would otherwise count as idle. Every SDK overlay
 * that opens a native window (`Modal`, `Drawer`, `BottomSheet`, the floating
 * menus, pickers, `Lightbox`, `Tour`) renders through this component instead
 * of `Modal` directly. The boundary is a `flex: 1` view, the size of the
 * window, so the content lays out exactly as it did as the `Modal`'s direct
 * children; `onTouchStart` does not take the responder from anything inside.
 *
 * @param props - `ModalProps`, forwarded to the `Modal`.
 * @returns The modal with its content inside an activity boundary.
 */
export function ActivityModal({ children, ...props }: ActivityModalProps) {
  return (
    <Modal {...props}>
      <IdleActivityBoundary style={styles.fill}>{children}</IdleActivityBoundary>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
