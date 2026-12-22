import type { MessageTable } from '../tempestLocale';

/**
 * `GoogleSignIn` labels, one per `text` variant, worded as Google's own
 * button words them in each language.
 */
export const GOOGLE_SIGN_IN_MESSAGES = {
  'pt-BR': {
    'tempest.googleSignIn.signinWith': 'Fazer login com o Google',
    'tempest.googleSignIn.signupWith': 'Inscrever-se com o Google',
    'tempest.googleSignIn.continueWith': 'Continuar com o Google',
    'tempest.googleSignIn.signin': 'Fazer login',
  },
  en: {
    'tempest.googleSignIn.signinWith': 'Sign in with Google',
    'tempest.googleSignIn.signupWith': 'Sign up with Google',
    'tempest.googleSignIn.continueWith': 'Continue with Google',
    'tempest.googleSignIn.signin': 'Sign in',
  },
} as const satisfies MessageTable<string>;
