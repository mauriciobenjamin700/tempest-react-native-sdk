import type { StyleProp, ViewStyle } from 'react-native';

import type { TempestLocale } from '../../../../services/i18n/tempestLocale';
import type { OAuthCredential, OAuthError } from '../../../../services/oauth/types';

import type { GoogleClientId } from './googleAuth';

/** Visual theme of {@link GoogleSignInProps}, as in Google's button. */
export type GoogleSignInTheme = 'filled_blue' | 'filled_black' | 'outline';
/** Label variant of {@link GoogleSignInProps}. */
export type GoogleSignInText = 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
/** Shape of {@link GoogleSignInProps}; `circle`/`square` render only the mark. */
export type GoogleSignInShape = 'rectangular' | 'pill' | 'circle' | 'square';
/** Size of {@link GoogleSignInProps}. */
export type GoogleSignInSize = 'large' | 'medium' | 'small';

/** Props of the `GoogleSignIn` button. */
export type GoogleSignInProps = {
  /**
   * OAuth client id — one string, or `{ ios, android, web }`. Native divergence:
   * the web SDK takes `component` (`@react-oauth/google`'s `GoogleLogin`); here
   * the SDK runs the flow itself with `expo-auth-session`.
   */
  clientId: GoogleClientId;
  /** Fired with the ID token on success. */
  onSuccess: (credential: OAuthCredential) => void | Promise<void>;
  /** Fired with a normalized error, including an `onSuccess` that throws. Closing the browser is not an error. */
  onError?: (error: OAuthError) => void;
  /**
   * Locale of Google's consent screen (sent as `hl`) and of the button label
   * (`tempest.googleSignIn.*`). Without it the label follows the
   * `I18nProvider` (catalog, then the built-in table), and with neither it
   * stays English, as before the catalog existed.
   */
  locale?: TempestLocale;
  /** Button label (and accessible name); wins over the catalog. Native addition. */
  label?: string;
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
  /**
   * Server-issued nonce copied into the ID token's `nonce` claim. On web Google
   * requires one for the `id_token` response, so a random one is generated when
   * omitted (verify it server-side by passing your own).
   */
  nonce?: string;
  /**
   * Redirect URI. Default: the reversed client id
   * (`com.googleusercontent.apps.<id>:/oauthredirect`) on iOS, the current
   * origin on web, and none on Android — Google's Android clients reject
   * custom-scheme redirects, so the button stays disabled there until you pass
   * one your client allows (or use native Google Sign-In).
   */
  redirectUri?: string;
  /** Scopes. Default `["openid", "profile", "email"]`. */
  scopes?: string[];
  style?: StyleProp<ViewStyle>;
};
