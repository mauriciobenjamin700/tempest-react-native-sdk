import { useAuthRequest, makeRedirectUri, ResponseType } from 'expo-auth-session';
import { useState } from 'react';
import { Platform, Pressable, type StyleProp, Text, type ViewStyle } from 'react-native';

import type { OAuthCredential, OAuthError } from '@/services/oauth';
import { useStyles } from '@/shared/hooks';

import {
  completeGoogleSignIn,
  GOOGLE_DISCOVERY,
  resolveGoogleClientId,
  type GoogleClientId,
} from './googleAuth';
import { createStyles } from './styles.module';

export type GoogleSignInTheme = 'filled_blue' | 'filled_black' | 'outline';
export type GoogleSignInText = 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
export type GoogleSignInShape = 'rectangular' | 'pill' | 'circle' | 'square';
export type GoogleSignInSize = 'large' | 'medium' | 'small';

/** Props of {@link GoogleSignIn}. */
export type GoogleSignInProps = {
  /**
   * OAuth client id — one string, or `{ ios, android, web }`. Native divergence:
   * the web SDK takes `component` (`@react-oauth/google`'s `GoogleLogin`); here
   * the SDK runs the flow itself with `expo-auth-session`.
   */
  clientId: GoogleClientId;
  /** Fired with the ID token on success. */
  onSuccess: (credential: OAuthCredential) => void | Promise<void>;
  /** Fired with a normalized error. Closing the browser is not an error. */
  onError?: (error: OAuthError) => void;
  /** Locale of Google's consent screen (sent as `hl`). */
  locale?: string;
  /** Visual theme. Default `"outline"`. */
  theme?: GoogleSignInTheme;
  /** Button text variant. Default `"signin_with"`. */
  text?: GoogleSignInText;
  /** Button shape. Default `"rectangular"`. */
  shape?: GoogleSignInShape;
  /** Button size. Default `"large"`. */
  size?: GoogleSignInSize;
  /** Accepted for parity; One Tap does not exist outside the browser. */
  disableOneTap?: boolean;
  /** Fixed width in px. */
  width?: number;
  /** Server-issued nonce copied into the ID token's `nonce` claim. */
  nonce?: string;
  /** Redirect URI. Default: `makeRedirectUri()` (the app scheme). */
  redirectUri?: string;
  /** Scopes. Default `["openid", "profile", "email"]`. */
  scopes?: string[];
  style?: StyleProp<ViewStyle>;
};

const LABELS: Record<GoogleSignInText, string> = {
  signin_with: 'Sign in with Google',
  signup_with: 'Sign up with Google',
  continue_with: 'Continue with Google',
  signin: 'Sign in',
};

/**
 * "Sign in with Google" button that returns the ID token, on Android, iOS and
 * web, through `expo-auth-session` (code + PKCE on native, `id_token` on web).
 * Same callbacks and visual props as the web SDK. Icon-only shapes
 * (`circle`/`square`) render just the "G" mark and keep the label as the
 * accessibility label. On web, call `WebBrowser.maybeCompleteAuthSession()` in
 * the redirect route so the popup closes.
 */
export function GoogleSignIn({
  clientId,
  onSuccess,
  onError,
  locale,
  theme = 'outline',
  text = 'signin_with',
  shape = 'rectangular',
  size = 'large',
  width,
  nonce,
  redirectUri,
  scopes = ['openid', 'profile', 'email'],
  style,
}: GoogleSignInProps) {
  const styles = useStyles(createStyles);
  const [busy, setBusy] = useState<boolean>(false);
  const resolvedClientId = resolveGoogleClientId(clientId);
  const isWeb = Platform.OS === 'web';
  const extraParams: Record<string, string> = {};
  if (locale) extraParams.hl = locale;
  if (nonce) extraParams.nonce = nonce;
  const [request, , promptAsync] = useAuthRequest(
    {
      clientId: resolvedClientId,
      redirectUri: redirectUri ?? makeRedirectUri(),
      scopes,
      responseType: isWeb ? ResponseType.IdToken : ResponseType.Code,
      usePKCE: !isWeb,
      extraParams,
    },
    GOOGLE_DISCOVERY
  );
  const label = LABELS[text];
  const iconOnly = shape === 'circle' || shape === 'square';
  const disabled = !request || busy || !resolvedClientId;

  async function handlePress(): Promise<void> {
    setBusy(true);
    try {
      const outcome = await completeGoogleSignIn(await promptAsync(), request, resolvedClientId);
      if (outcome.kind === 'success') await onSuccess(outcome.credential);
      else if (outcome.kind === 'error') onError?.(outcome.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, busy }}
      disabled={disabled}
      onPress={() => void handlePress()}
      style={({ pressed }) => [
        styles.base,
        styles[`size_${size}`],
        styles[`shape_${shape}`],
        styles[`theme_${theme}`],
        width !== undefined && { width },
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}>
      <Text style={[styles.mark, styles[`text_${theme}`]]}>G</Text>
      {iconOnly ? null : <Text style={[styles.label, styles[`text_${theme}`]]}>{label}</Text>}
    </Pressable>
  );
}
