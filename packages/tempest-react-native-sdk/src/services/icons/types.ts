import type { ComponentType } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

/**
 * Props every icon component receives from `<Icon>`. Solar icons
 * (`@solar-icons/react-native`) and `lucide-react-native` icons both accept
 * this shape, so either can be registered.
 */
export interface IconComponentProps {
  size?: number;
  color?: string;
  strokeWidth?: number | string;
  accessible?: boolean;
  accessibilityLabel?: string;
  accessibilityRole?: 'image';
  accessibilityElementsHidden?: boolean;
  importantForAccessibility?: 'no-hide-descendants';
  'aria-hidden'?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * A component that draws one icon. Native counterpart of lucide's
 * `LucideIcon` type in `tempest-react-sdk`.
 */
export type IconComponent = ComponentType<IconComponentProps>;
