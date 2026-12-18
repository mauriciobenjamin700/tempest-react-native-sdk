import { type ComponentRef, type ReactNode, useEffect, useRef } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { notifyTourTargetLayout, registerTourTarget } from './tourTargetRegistry';

/** Props of {@link TourTarget}. */
export type TourTargetProps = {
  /** Name a `TourStep.target` points at (`"novo-pedido"`, `"#novo-pedido"` or `"[data-tour='novo-pedido']"`). */
  name: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Marks an element a {@link Tour} step can highlight, the native stand-in for
 * the CSS selector the web SDK resolves with `document.querySelector`.
 *
 * Registered by name in an observable module-level registry while mounted, so
 * a tour can still be declared as data without threading refs to whoever
 * renders it. The tour re-resolves its target when one registers (a `Tour`
 * rendered before its targets, or a target that mounts late) and measures it
 * again on every `onLayout` of the target.
 *
 * @example
 * <TourTarget name="novo-pedido"><Button label="Novo pedido" /></TourTarget>
 */
export function TourTarget({ name, children, style }: TourTargetProps) {
  const ref = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => registerTourTarget(name, ref), [name]);

  return (
    <View ref={ref} collapsable={false} style={style} onLayout={notifyTourTargetLayout}>
      {children}
    </View>
  );
}
