import { Host, Snackbar, SnackbarHost, type SnackbarHostRef } from '@expo/ui/jetpack-compose';
import { type ReactNode, useMemo, useRef } from 'react';
import { type ColorValue, type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '@/shared/hooks';

import { assertAndroidPlatform } from '../../platform';
import { type MaterialSnackbarApi, MaterialSnackbarContext } from './context';
import { createStyles } from './styles.module';

export {
  type MaterialSnackbarApi,
  type MaterialSnackbarOptions,
  type MaterialSnackbarResult,
  useMaterialSnackbar,
} from './context';
export { type AndroidToastDuration, showAndroidToast } from './showAndroidToast';

/** Props of {@link MaterialSnackbarProvider}. */
export type MaterialSnackbarProviderProps = {
  children: ReactNode;
  /** Container color. Defaults to Material 3 `inverseSurface`. */
  containerColor?: ColorValue;
  /** Message color. Defaults to Material 3 `inverseOnSurface`. */
  contentColor?: ColorValue;
  /** Action label color. Defaults to Material 3 `inversePrimary`. */
  actionContentColor?: ColorValue;
  /** Color of the close icon shown by `show({ withDismissAction: true })`. */
  dismissActionContentColor?: ColorValue;
  /** Puts the action below the message, for long labels. Default `false`. */
  actionOnNewLine?: boolean;
  /** Style of the full-size root view. */
  style?: StyleProp<ViewStyle>;
};

function SnackbarLayer({
  children,
  style,
  ...snackbarProps
}: MaterialSnackbarProviderProps) {
  const styles = useStyles(createStyles);
  const hostRef = useRef<SnackbarHostRef>(null);
  const api = useMemo<MaterialSnackbarApi>(
    () => ({
      show: (options) =>
        hostRef.current ? hostRef.current.showSnackbar(options) : Promise.resolve('dismissed'),
    }),
    []
  );

  return (
    <MaterialSnackbarContext.Provider value={api}>
      <View style={[styles.root, style]}>
        {children}
        <View style={styles.host} pointerEvents="box-none" accessibilityLiveRegion="polite">
          <Host matchContents={{ vertical: true }}>
            <SnackbarHost ref={hostRef}>
              <Snackbar {...snackbarProps} />
            </SnackbarHost>
          </Host>
        </View>
      </View>
    </MaterialSnackbarContext.Provider>
  );
}

/**
 * Hosts Material 3 snackbars (Jetpack Compose `SnackbarHost` through
 * `@expo/ui`) at the bottom of its subtree and exposes `useMaterialSnackbar`.
 * This is the Android-native sibling of the web SDK `ToastProvider` /
 * `useToast`; the API follows Compose (`message`, `actionLabel`, `duration`,
 * `withDismissAction`, promise of the result) rather than the web toast
 * variants.
 *
 * Divergence from the other `/android` components: as it wraps the app, it
 * never drops its `children`. Off Android it still throws in development, but
 * in production it renders only `children` and `show` resolves `'dismissed'`.
 *
 * @example
 * <MaterialSnackbarProvider><App /></MaterialSnackbarProvider>
 * const { show } = useMaterialSnackbar();
 * const result = await show({ message: 'Item removido', actionLabel: 'Desfazer' });
 */
export function MaterialSnackbarProvider(props: MaterialSnackbarProviderProps) {
  if (!assertAndroidPlatform('MaterialSnackbarProvider')) {
    return <>{props.children}</>;
  }
  return <SnackbarLayer {...props} />;
}
