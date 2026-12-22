import { useAuthRequest, makeRedirectUri, ResponseType } from 'expo-auth-session';
import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { Platform, Pressable, Text } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import {
  completeGoogleSignIn,
  defaultGoogleRedirectUri,
  GOOGLE_DISCOVERY,
  resolveGoogleClientId,
} from './googleAuth';
import { createStyles } from './styles.module';
import { GOOGLE_SIGN_IN_LABELS, type GoogleSignInProps } from './types';

export type {
  GoogleSignInProps,
  GoogleSignInShape,
  GoogleSignInSize,
  GoogleSignInText,
  GoogleSignInTheme,
} from './types';

/**
 * "Sign in with Google" button that returns the ID token, on Android, iOS and
 * web, through `expo-auth-session` (code + PKCE on native, `id_token` on web).
 * Same callbacks and visual props as the web SDK. Icon-only shapes
 * (`circle`/`square`) render just the "G" mark and keep the label as the
 * accessibility label. On web, call `WebBrowser.maybeCompleteAuthSession()` in
 * the redirect route so the popup closes. A failure after the provider answers
 * (an `onSuccess` that throws or rejects, a prompt that throws) goes to
 * `onError` as an `OAuthError` with the cause in `raw`, never an unhandled
 * rejection; without `onError` it is dropped.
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
  const [generatedNonce] = useState<string>(() => randomUUID());
  const resolvedClientId = resolveGoogleClientId(clientId);
  const isWeb = Platform.OS === 'web';
  const redirect = redirectUri ?? defaultGoogleRedirectUri(resolvedClientId);
  const extraParams: Record<string, string> = {};
  if (locale) extraParams.hl = locale;
  const requestNonce = nonce ?? (isWeb ? generatedNonce : undefined);
  if (requestNonce) extraParams.nonce = requestNonce;
  const [request, , promptAsync] = useAuthRequest(
    {
      clientId: resolvedClientId,
      redirectUri: redirect ?? makeRedirectUri(),
      scopes,
      responseType: isWeb ? ResponseType.IdToken : ResponseType.Code,
      usePKCE: !isWeb,
      extraParams,
    },
    GOOGLE_DISCOVERY
  );
  const label = GOOGLE_SIGN_IN_LABELS[text];
  const iconOnly = shape === 'circle' || shape === 'square';
  const disabled = !request || busy || !resolvedClientId || !redirect;

  async function handlePress(): Promise<void> {
    setBusy(true);
    try {
      const outcome = await completeGoogleSignIn(await promptAsync(), request, resolvedClientId);
      if (outcome.kind === 'success') await onSuccess(outcome.credential);
      else if (outcome.kind === 'error') onError?.(outcome.error);
    } catch (raw) {
      onError?.({ provider: 'google', message: raw instanceof Error ? raw.message : 'Google login failed', raw });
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
