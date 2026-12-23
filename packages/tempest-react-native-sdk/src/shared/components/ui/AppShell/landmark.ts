import { createContext } from 'react';

/**
 * `true` inside the content area of an `AppShell`, which already carries the
 * `main` role, so a `Page` rendered there drops its own and the screen keeps
 * a single main landmark (web SDK #856).
 */
export const MainLandmarkContext = createContext<boolean>(false);

/**
 * `true` inside the `bottomNav` slot of an `AppShell`, which already pads the
 * bottom and side safe-area insets, so a `BottomNavigation` there does not
 * pad them a second time.
 */
export const BottomNavSlotContext = createContext<boolean>(false);
