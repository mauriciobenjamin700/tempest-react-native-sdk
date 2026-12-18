/** Locales the auth components ship sentences for. */
export type AuthLocale = 'pt-BR' | 'en';

/**
 * Sentences of `AuthForm`, its presets and `AuthPage`, copied from the web SDK
 * `tempest.auth.*` catalog. There is no `I18nProvider` on native yet, so the
 * components take a `locale` prop (default `"pt-BR"`) instead.
 */
export const AUTH_MESSAGES = {
  'pt-BR': {
    submit: 'Enviar',
    divider: 'ou',
    error: 'Não foi possível concluir agora. Tente de novo.',
    email: 'E-mail',
    emailPlaceholder: 'voce@exemplo.com',
    password: 'Senha',
    name: 'Nome',
    forgotHelper: 'Enviaremos um link para você criar uma nova senha.',
    newPassword: 'Nova senha',
    confirmPassword: 'Confirme a nova senha',
    signIn: 'Entrar',
    signUp: 'Cadastre-se',
    createAccount: 'Criar conta',
    resetPassword: 'Redefinir senha',
    sendLink: 'Enviar link',
    forgotPassword: 'Esqueceu a senha?',
    signUpPrompt: 'Não tem uma conta?',
    signInPrompt: 'Já tem uma conta?',
    rememberedPrompt: 'Lembrou a senha?',
    hints: 'Requisitos da senha',
    back: 'Voltar',
    emailRequired: 'Informe seu e-mail',
    emailInvalid: 'Informe um e-mail válido',
    passwordMin: 'A senha deve ter no mínimo 8 caracteres',
    nameRequired: 'Informe seu nome completo',
    passwordMismatch: 'As senhas não coincidem',
  },
  en: {
    submit: 'Submit',
    divider: 'or',
    error: "We couldn't finish that now. Try again.",
    email: 'Email',
    emailPlaceholder: 'you@example.com',
    password: 'Password',
    name: 'Name',
    forgotHelper: "We'll send you a link to create a new password.",
    newPassword: 'New password',
    confirmPassword: 'Confirm the new password',
    signIn: 'Sign in',
    signUp: 'Sign up',
    createAccount: 'Create account',
    resetPassword: 'Reset password',
    sendLink: 'Send link',
    forgotPassword: 'Forgot your password?',
    signUpPrompt: "Don't have an account?",
    signInPrompt: 'Already have an account?',
    rememberedPrompt: 'Remembered your password?',
    hints: 'Password requirements',
    back: 'Back',
    emailRequired: 'Enter your email',
    emailInvalid: 'Enter a valid email',
    passwordMin: 'The password must have at least 8 characters',
    nameRequired: 'Enter your full name',
    passwordMismatch: "The passwords don't match",
  },
} as const;

/** One auth sentence key. */
export type AuthMessageKey = keyof (typeof AUTH_MESSAGES)['en'];
