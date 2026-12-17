import { createContext, type ReactNode } from 'react';

/**
 * Overlay to present inside the native window of the next `Modal` that
 * renders, used by `ModalsProvider` to stack its entries.
 *
 * On iOS a React Native `Modal` presents from the view controller of the
 * tree it is mounted in. Two `Modal`s mounted side by side both present
 * from the root controller, and UIKit refuses the second one because the
 * root controller is already presenting. Nesting each newer entry inside
 * the native window of the one below makes it present from that modal's
 * controller instead. `Modal` renders this layer after its own dialog and
 * resets the context to `null` for its children, so a `Modal` inside the
 * body does not render the layer a second time.
 */
export const OverlayLayerContext = createContext<ReactNode>(null);
