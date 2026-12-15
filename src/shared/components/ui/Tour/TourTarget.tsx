import { type ComponentRef, type ReactNode, type RefObject, useEffect, useRef } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

type TargetRef = RefObject<ComponentRef<typeof View> | null>;

const registry = new Map<string, TargetRef>();

/**
 * Turns a web SDK `TourStep.target` selector into a {@link TourTarget} name:
 * `#novo-pedido` and `[data-tour='novo-pedido']` both read `novo-pedido`, and
 * a bare name is returned as is, so tours declared for the web keep working.
 *
 * @param target - Selector or name from the step.
 * @returns The registry key.
 */
export function tourTargetKey(target: string): string {
  const attribute = /^\[[\w-]+=['"]?([^'"\]]+)['"]?\]$/.exec(target.trim());
  if (attribute) return attribute[1];
  return target.trim().replace(/^#/, '');
}

/**
 * Looks up the mounted {@link TourTarget} for a step target.
 *
 * @param target - Selector or name from the step.
 * @returns The target's ref, or `undefined` when it is not mounted.
 */
export function findTourTarget(target: string): TargetRef | undefined {
  return registry.get(tourTargetKey(target));
}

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
 * Registered by name in a module-level registry while mounted, so a tour can
 * still be declared as data without threading refs to whoever renders it.
 *
 * @example
 * <TourTarget name="novo-pedido"><Button label="Novo pedido" /></TourTarget>
 */
export function TourTarget({ name, children, style }: TourTargetProps) {
  const ref = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    const key = tourTargetKey(name);
    registry.set(key, ref);
    return () => {
      if (registry.get(key) === ref) registry.delete(key);
    };
  }, [name]);

  return (
    <View ref={ref} collapsable={false} style={style}>
      {children}
    </View>
  );
}
