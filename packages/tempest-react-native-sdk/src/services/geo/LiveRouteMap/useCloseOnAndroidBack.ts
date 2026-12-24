import { useEffect, useRef } from 'react';
import { BackHandler, Platform } from 'react-native';

/**
 * Registers an Android hardware back listener while `active` is `true`,
 * invoking `onClose` and returning `true` to consume the event.
 *
 * Reads `Platform.OS` during render and attaches no listener outside Android or
 * while inactive so back presses continue to the navigator.
 */
export function useCloseOnAndroidBack(active: boolean, onClose: () => void): void {
  const isAndroid = Platform.OS === 'android';
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!active || !isAndroid) return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onCloseRef.current();
      return true;
    });
    return () => subscription.remove();
  }, [active, isAndroid]);
}
