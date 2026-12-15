import {
  exchangeCodeAsync,
  type AuthRequest,
  type AuthSessionResult,
  type DiscoveryDocument,
} from 'expo-auth-session';
import { Platform } from 'react-native';

import type { OAuthCredential, OAuthError } from '@/services/oauth';

/** Google's OAuth 2.0 endpoints, so no discovery request is needed. */
export const GOOGLE_DISCOVERY: DiscoveryDocument = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
};

/** One Google client id, or one per platform (Google issues separate ones). */
export type GoogleClientId = string | { ios?: string; android?: string; web?: string };

/**
 * Pick the client id for the running platform.
 *
 * @param clientId - A single id or a per-platform map.
 * @returns The id, or `''` when the map has none for this platform.
 */
export function resolveGoogleClientId(clientId: GoogleClientId): string {
  if (typeof clientId === 'string') return clientId;
  if (Platform.OS === 'ios') return clientId.ios ?? '';
  if (Platform.OS === 'android') return clientId.android ?? '';
  return clientId.web ?? '';
}

/** Result of {@link completeGoogleSignIn}. */
export type GoogleSignInOutcome =
  | { kind: 'success'; credential: OAuthCredential }
  | { kind: 'error'; error: OAuthError }
  | { kind: 'cancelled' };

/**
 * Turn an `expo-auth-session` result into an ID token.
 *
 * Web uses the implicit `id_token` response; Android/iOS use the code flow with
 * PKCE (Google's native clients have no secret) and redeem the code here.
 *
 * @param result - What `promptAsync` resolved with.
 * @param request - The request that produced it (carries the PKCE verifier).
 * @param clientId - The client id used for the request.
 * @returns The credential, a normalized error, or `cancelled`.
 */
export async function completeGoogleSignIn(
  result: AuthSessionResult,
  request: AuthRequest | null,
  clientId: string
): Promise<GoogleSignInOutcome> {
  if (result.type === 'cancel' || result.type === 'dismiss' || result.type === 'opened') {
    return { kind: 'cancelled' };
  }
  if (result.type !== 'success') {
    const error = result.type === 'error' ? result.error : null;
    return {
      kind: 'error',
      error: {
        provider: 'google',
        code: error?.code ?? result.type,
        message: error?.message ?? 'Google login failed',
        raw: result,
      },
    };
  }
  try {
    let idToken: string | undefined = result.params.id_token ?? result.authentication?.idToken;
    if (!idToken && result.params.code) {
      const tokens = await exchangeCodeAsync(
        {
          clientId,
          code: result.params.code,
          redirectUri: request?.redirectUri ?? '',
          extraParams: request?.codeVerifier ? { code_verifier: request.codeVerifier } : undefined,
        },
        GOOGLE_DISCOVERY
      );
      idToken = tokens.idToken;
    }
    if (!idToken) {
      return {
        kind: 'error',
        error: { provider: 'google', message: 'Google returned no credential', raw: result },
      };
    }
    return { kind: 'success', credential: { idToken, provider: 'google', raw: result } };
  } catch (raw) {
    return {
      kind: 'error',
      error: {
        provider: 'google',
        message: raw instanceof Error ? raw.message : 'Google login failed',
        raw,
      },
    };
  }
}
