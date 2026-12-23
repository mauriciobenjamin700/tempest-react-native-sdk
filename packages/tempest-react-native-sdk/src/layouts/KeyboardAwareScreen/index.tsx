import {
  KeyboardAvoidingView,
  type KeyboardAvoidingViewProps,
  Platform,
  StyleSheet,
  View,
} from 'react-native';

/**
 * Props of {@link KeyboardAwareScreen}: every `KeyboardAvoidingView` prop,
 * with `behavior` defaulting to `'padding'`.
 */
export type KeyboardAwareScreenProps = KeyboardAvoidingViewProps;

/**
 * Keeps a form above the virtual keyboard: a `flex: 1` `KeyboardAvoidingView`
 * with `behavior="padding"` on iOS and Android, the setting the Expo keyboard
 * guide recommends on both (the iOS keyboard covers the app, and Expo apps on
 * Android are edge-to-edge, so the window no longer resizes). Wrap the screen
 * around a `ScreenLayout`, an `AuthPage` or a `Chat`; a scroll view inside it
 * shrinks to the space left and keeps scrolling. Under a navigation header,
 * pass the header height as `keyboardVerticalOffset` (e.g. `useHeaderHeight()`).
 * Do not combine it with `softwareKeyboardLayoutMode: "pan"`, which moves the
 * window as well.
 *
 * On the web it is a plain `flex: 1` view: the browser resizes the viewport
 * for its keyboard itself.
 *
 * @example
 * <KeyboardAwareScreen>
 *   <ScreenLayout>
 *     <LoginForm onSubmit={signIn} />
 *   </ScreenLayout>
 * </KeyboardAwareScreen>
 */
export function KeyboardAwareScreen({
  behavior = 'padding',
  style,
  children,
  ...props
}: KeyboardAwareScreenProps) {
  if (Platform.OS === 'web') {
    const {
      keyboardVerticalOffset: _offset,
      contentContainerStyle: _content,
      enabled: _enabled,
      ...viewProps
    } = props;
    return (
      <View style={[styles.fill, style]} {...viewProps}>
        {children}
      </View>
    );
  }
  return (
    <KeyboardAvoidingView behavior={behavior} style={[styles.fill, style]} {...props}>
      {children}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
