import type { ComponentProps } from 'react';

import { useTheme } from '../../shared/hooks/useTheme';

import { Host } from './swiftUI';

/**
 * Wraps SwiftUI's `Host` with the app's active `colorScheme` so native iOS
 * controls follow the app theme instead of the system appearance.
 *
 * @param props - Props forwarded to `@expo/ui/swift-ui`'s `Host`.
 * @returns The themed `Host` element.
 */
export function ThemedHost(props: ComponentProps<typeof Host>) {
  const theme = useTheme();
  return <Host {...props} colorScheme={theme.mode} />;
}
