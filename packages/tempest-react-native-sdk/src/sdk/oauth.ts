/**
 * `tempest-react-native-sdk/oauth` entry.
 */
export {
  exchangeOAuthCallback,
  OAuthCallbackError,
  readOAuthCallbackParams,
  type ExchangeOAuthCallbackOptions,
  type OAuthExchangeClient,
  type OAuthExchangeRequest,
  type OAuthCallbackErrorReason,
  type OAuthCallbackParams,
  type ReadOAuthCallbackOptions,
} from '../services/oauth/callback';
export {
  useOAuthCallback,
  type UseOAuthCallbackOptions,
  type UseOAuthCallbackResult,
} from '../services/oauth/use-oauth-callback';
export { type OAuthCredential, type OAuthError } from '../services/oauth/types';

export { GoogleSignIn } from '../shared/components/ui/GoogleSignIn';

export { type GoogleClientId } from '../shared/components/ui/GoogleSignIn/googleAuth';

export {
  type GoogleSignInProps,
  type GoogleSignInShape,
  type GoogleSignInSize,
  type GoogleSignInText,
  type GoogleSignInTheme,
} from '../shared/components/ui/GoogleSignIn/types';
