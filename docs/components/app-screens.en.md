# Ready-made app screens

Sign-in, sign-up, "forgot password", "new password", the intro tour, home and settings are
the first screens of almost every app, and the ones most copied from project to project.
This page shows the components that replace that work:

- **`AuthPage`**: the shell of an auth screen (brand, title, back button and the
  responsive layout).
- **`AuthForm`**: the form generated from a **list of fields** and a schema, with four
  ready presets: `LoginForm`, `SignUpForm`, `ForgotPasswordForm` and `ResetPasswordForm`.
- **`OnboardingScreen`**, **`HomeShellScreen`** and **`SettingsShellScreen`**: complete
  intro, home and settings screens, plus the pieces they are made of (`OnboardingSlide`,
  `StepIndicator`, `QuickActionCard`, `UserProfileCard`, `EditProfileModal`).

The app only passes what is its own: the brand, the fields and what happens on submit. 🚀

| Component | Subpath |
| --- | --- |
| `AuthPage`, `AuthForm`, presets, schemas and field lists | `tempest-react-native-sdk/ui` |
| `OnboardingScreen`, `HomeShellScreen`, `SettingsShellScreen` and pieces | `tempest-react-native-sdk/screens` |

The status screens (`StatusPage`, `NotFoundPage`, `ErrorPage`, `PermissionPage`,
`ForceUpdatePage`, `MaintenancePage`) and `ProfilePage` live in the
[Ready-made pages](../tutorial/pages.md) tutorial; this page does not repeat them.

!!! info "What stays in the app"
    Redirecting after sign-in, storing the session, showing a toast, calling the API: all
    of that stays in the app's `onSubmit`. The components draw the screen and hand back the
    validated values; they know nothing about your backend.

## Installation

`/ui` needs nothing beyond the SDK's root dependencies. `/screens` imports Reanimated
(the `EditProfileModal` sheet) and `expo-constants` (`SettingsScreen`) as soon as it
loads:

```bash
npx expo install react-native-reanimated react-native-worklets expo-constants
```

!!! tip "The other `/screens` peers"
    The peers table on the [installation](../installation.md) page also lists
    `expo-application`, `expo-updates`, `expo-camera`, `expo-audio`, `expo-location` and
    `expo-notifications`. They are loaded on demand by the [tutorial](../tutorial/pages.md)
    pages (`ForceUpdatePage`, `PermissionPage`): install only the one the page you use
    asks for.

## First step: a sign-in screen

A complete sign-in screen, with layout, validation, a "forgot password" link and a
sign-up link:

```tsx title="src/app/login.tsx"
import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform } from 'react-native';

import { createApiClient } from 'tempest-react-native-sdk/http';
import { AuthPage, LoginForm } from 'tempest-react-native-sdk/ui';

const api = createApiClient({ baseURL: 'https://api.example.com' });

export default function LoginScreen() {
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <AuthPage brand="Acme" back="/" title="Welcome!" subtitle="Sign in to your account to continue">
        <LoginForm
          locale="en"
          onSubmit={async (values) => {
            await api.post('/auth/login', { body: values });
            router.replace('/');
          }}
          links={{ forgotPassword: '/forgot-password', signUp: '/sign-up' }}
        />
      </AuthPage>
    </KeyboardAvoidingView>
  );
}
```

Piece by piece:

- **`<AuthPage>`** draws the screen. In a window narrower than 768 dp: a top area in the
  theme accent color with the "Back" button and the brand, and a sheet with rounded top
  corners holding the form (scrollable). From 768 dp on (tablet, web): brand panel on the
  left, form on the right, half and half.
- **`back="/"`** becomes a "Back" button that navigates with Expo Router.
- **`title`** gets `role="heading"`; **`subtitle`** is the line under it.
- **`<LoginForm>`** brings the e-mail and password fields, the schema (`loginSchema`),
  the submit button, the "Forgot your password?" link above the button and the "Don't
  have an account? Sign up" line below.
- **`onSubmit`** receives the **already validated** values: the e-mail arrives trimmed
  and lower-cased. While the promise runs, the button is disabled and announces `busy`
  to screen readers.

!!! tip "Keyboard"
    `AuthPage` follows rotation and resizes (`useWindowDimensions`), but does not lift the
    content when the keyboard opens. Wrap the screen in `KeyboardAvoidingView`, as in the
    example, when the form sits low.

## `AuthPage`: the shell

```tsx
import { router } from 'expo-router';
import { Text } from 'react-native';

import { createApiClient } from 'tempest-react-native-sdk/http';
import { AuthPage, SignUpForm } from 'tempest-react-native-sdk/ui';

const api = createApiClient({ baseURL: 'https://api.example.com' });

export default function SignUpScreen() {
  return (
    <AuthPage
      locale="en"
      brand={<Text style={{ fontSize: 32, fontWeight: '700', color: '#fff' }}>Acme</Text>}
      title="Create your account"
      aside={{
        background: '#1e3a8a',
        color: '#ffffff',
        content: 'Everything your team needs, in one app.',
      }}
      breakpoint={600}
      back={{ label: 'Home', onClick: () => router.back() }}
      footer="By continuing you accept the terms of use.">
      <SignUpForm
        locale="en"
        onSubmit={async (values) => {
          await api.post('/auth/signup', { body: values });
        }}
        links={{ signIn: '/login' }}
      />
    </AuthPage>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `brand` | `ReactNode` | — | Brand on the colored panel (or at the top of the card with `variant="card"`). Bare text is wrapped in a `Text`. |
| `title` | `ReactNode` | — | Screen title, with `role="heading"`. |
| `subtitle` | `ReactNode` | — | Line under the title. |
| `aside` | `AuthPageAside` | — | Brand panel: `background` (color), `color` (text color) and `content` (extra content). |
| `variant` | `'split' \| 'card'` | `'split'` | `split`: colored top + sheet on phones, half and half from `breakpoint` on. `card`: one centered card, no panel. |
| `breakpoint` | `number` | `768` | Window width, in dp, at which `split` turns into two columns. |
| `back` | `string \| AuthPageBackAction` | — | Route (or `http(s)` URL) of the back button, or an object `{ to?, label?, onClick? }`. |
| `footer` | `ReactNode` | — | Footer under the form. |
| `headingLevel` | `1` to `6` | `1` | Title level (becomes `aria-level`). |
| `as` | `'main' \| 'div'` | `'main'` | `main` sets `role="main"`; `div` sets no landmark (use it when the screen already has one). |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Language of the back button's default label (`tempest.auth.back`). English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `children` | `ReactNode` | — | The form. Bare text is wrapped in a `Text`. |

`AuthPage` also accepts `View` props (`style`, `testID`...).

!!! info "Difference from web"
    `aside.background` must be a **color**: a gradient or an image is not a React Native
    `backgroundColor`. For a background image, put an `Image` in `aside.content`. The
    default is the theme accent color (`accent`).

### The `card` variant

No colored panel: one centered card with the brand at the top and the back button above
it. Good for secondary screens such as password recovery:

```tsx
import { router } from 'expo-router';

import { createApiClient } from 'tempest-react-native-sdk/http';
import { AuthPage, ForgotPasswordForm } from 'tempest-react-native-sdk/ui';

const api = createApiClient({ baseURL: 'https://api.example.com' });

export default function ForgotPasswordScreen() {
  return (
    <AuthPage locale="en" variant="card" brand="Acme" title="Recover password" back="/login">
      <ForgotPasswordForm
        locale="en"
        onSubmit={async ({ email }) => {
          await api.post('/auth/forgot-password', { body: { email } });
          router.replace('/login');
        }}
        links={{ signIn: '/login' }}
      />
    </AuthPage>
  );
}
```

### The back button

`back` takes a string (the route) or an `AuthPageBackAction`:

| Field | Type | Description |
| --- | --- | --- |
| `to` | `string` | Expo Router route (`/login`) or `http(s)` URL, opened in the browser. |
| `label` | `string` | Visible label and accessible name. Default "Voltar" / "Back". |
| `onClick` | `() => void` | Called on press, alone or together with `to` (name kept from the web API). |

## `AuthForm`: the form from a list

Each preset is an `AuthForm` with schema, fields and texts already set. When no preset
fits, use `AuthForm` directly. A magic-link sign-in, e-mail only:

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
import { AuthForm, authEmail, type AuthSchema } from 'tempest-react-native-sdk/ui';

const api = createApiClient({ baseURL: 'https://api.example.com' });
const emailOnly = authEmail({ emailRequired: 'Enter your email', emailInvalid: 'Enter a valid email' });

const magicLinkSchema: AuthSchema<{ email: string }> = {
  safeParse: (input) => {
    const result = emailOnly.safeParse((input as { email?: unknown }).email);
    if (result.success) return { success: true, data: { email: result.data } };
    return {
      success: false,
      error: { issues: result.error.issues.map((issue) => ({ ...issue, path: ['email'] })) },
    };
  },
};

export function MagicLinkForm() {
  return (
    <AuthForm
      locale="en"
      schema={magicLinkSchema}
      fields={[{ name: 'email', type: 'email', label: 'Email', placeholder: 'you@example.com' }]}
      submitLabel="Get a sign-in link"
      onSubmit={async (values) => {
        await api.post('/auth/magic-link', { body: values });
      }}
    />
  );
}
```

### The schema: any `safeParse`

`schema` is an `AuthSchema<T>`: any object with a zod-shaped `safeParse(input)`
(`{ success: true, data }` or `{ success: false, error: { issues } }`). A zod schema works
unchanged; the SDK does not depend on zod and ships its own validators with the same
contract.

The form uses the **first item of each issue's `path`** as the name of the field that
gets the message. That is why, in the example above, the `authEmail` message (which
validates a bare value, with `path: []`) is moved to `['email']`.

!!! info "Difference from web"
    On the web `AuthForm` uses react-hook-form + zod. On native the validation is the
    SDK's own: it runs on submit and, after the first submit, on every change. There is no
    `errorOptions` (`describeApiError`) and the first invalid field is not focused.

### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `schema` | `AuthSchema<T>` | — | Validates the values and sets the type `onSubmit` receives. |
| `fields` | `readonly AuthField[]` | — | The fields, in display order. `name` must be a key of the schema. |
| `onSubmit` | `(values: T) => Promise<void> \| void` | — | Receives the validated values. Throw to fail (see [Server errors](#server-errors)). |
| `submitLabel` | `string` | "Enviar" / "Submit" | Button label. |
| `defaultValues` | `Partial<Record<field, unknown>>` | — | Initial values. Missing ones start as `""` (`false` for `checkbox`). |
| `beforeSubmit` | `ReactNode` | — | Content above the button. Bare text is wrapped in a `Text`. |
| `afterSubmit` | `ReactNode` | — | Content below the form. |
| `social` | `ReactNode` | — | Social sign-in buttons, under a divider reading `labels.divider`. |
| `labels` | `Partial<AuthFormLabels>` | — | `divider` ("ou" / "or") and `error` (generic alert sentence). |
| `onError` | `(error: unknown) => void` | — | Receives every error `onSubmit` threw, after it is shown. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Language of the default texts (`tempest.auth.*`). English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

### The fields: `AuthField`

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `string` | — | Key of the value in the schema. |
| `label` | `ReactNode` | — | Visible label. Rich content works for `checkbox`; elsewhere keep it text. |
| `type` | `AuthFieldType` | `'text'` | Control used (table below). |
| `placeholder` | `string` | — | Example text. |
| `autoComplete` | `string` | per type | `email`, `current-password` and `tel` by default for the matching types. |
| `helperText` | `ReactNode` | — | Help under the field, replaced by the error when there is one. |
| `required` | `boolean` | — | Marks the label as required. The rule lives in the schema. |
| `showStrength` | `boolean` | — | `password` only: show the strength meter. |
| `length` | `number` | `6` | `pin` only: number of cells. |
| `render` | `(props: AuthFieldRenderProps) => ReactNode` | — | Render the control yourself. |

| `type` | Control | Keyboard |
| --- | --- | --- |
| `text` | `Input` | default |
| `email` | `Input`, no auto-capitalization | `email-address` |
| `password` | `PasswordInput` (with eye toggle; meter with `showStrength`) | default |
| `phone`, `cpf`, `cnpj` | `Input` with the SDK mask applied while typing | `number-pad` |
| `checkbox` | `Checkbox` (`boolean` value) | — |
| `pin` | `PinInput` (numeric by default) | `number-pad` |

!!! info "Difference from web"
    `phone`, `cpf` and `cnpj` use `Input` with the `/utils` masks; the web masked inputs
    do not exist as components on native.

### A field no type covers: `render`

`render` receives `field` (`name`, `value`, `onChange(value)`, `onBlur`), `fieldState`
(`invalid` and `error`), the resolved `error` and the `config` itself:

```tsx
import { Text, View } from 'react-native';

import { createApiClient } from 'tempest-react-native-sdk/http';
import {
  AuthForm,
  authEmail,
  SegmentedControl,
  type AuthField,
  type AuthSchema,
  type AuthSchemaIssue,
} from 'tempest-react-native-sdk/ui';

const api = createApiClient({ baseURL: 'https://api.example.com' });
const emailOnly = authEmail({ emailRequired: 'Enter your email', emailInvalid: 'Enter a valid email' });

type Account = { email: string; kind: string };

const accountSchema: AuthSchema<Account> = {
  safeParse: (input) => {
    const values = (input ?? {}) as { email?: unknown; kind?: unknown };
    const email = emailOnly.safeParse(values.email);
    const issues: AuthSchemaIssue[] = email.success
      ? []
      : email.error.issues.map((issue) => ({ ...issue, path: ['email'] }));
    if (values.kind !== 'personal' && values.kind !== 'business') {
      issues.push({ path: ['kind'], message: 'Choose an account type' });
    }
    if (!email.success || issues.length > 0) return { success: false, error: { issues } };
    return { success: true, data: { email: email.data, kind: String(values.kind) } };
  },
};

const accountFields: AuthField<keyof Account>[] = [
  {
    name: 'kind',
    label: 'Account type',
    render: ({ field, error }) => (
      <View style={{ gap: 6 }}>
        <SegmentedControl
          value={String(field.value || 'personal')}
          onChange={field.onChange}
          options={[
            { value: 'personal', label: 'Personal' },
            { value: 'business', label: 'Business' },
          ]}
        />
        {error ? <Text style={{ color: '#dc2626' }}>{error}</Text> : null}
      </View>
    ),
  },
  { name: 'email', type: 'email', label: 'Email' },
];

export function AccountForm() {
  return (
    <AuthForm
      locale="en"
      schema={accountSchema}
      fields={accountFields}
      defaultValues={{ kind: 'personal' }}
      submitLabel="Continue"
      onSubmit={async (values) => {
        await api.post('/accounts', { body: values });
      }}
    />
  );
}
```

!!! info "Difference from web"
    On the web, `field` is react-hook-form's (with a `ref`). On native it is the SDK's own
    binding, with no `ref`, and `onBlur` does nothing: validation does not depend on
    blur.

### Server errors

Throw the error inside `onSubmit` and the form shows:

- **An error with a `fields` map** (the `TempestApiError` of a FastAPI 422, already parsed
  by the `tempest-react-native-sdk/http` client): each message goes to the field of the
  same name. **Only names declared in `fields`** are marked; messages for fields the
  screen does not show go to the alert above the form.
- **Any other error**: an `Alert` above the fields with `labels.error` ("We couldn't
  finish that now. Try again." in English).
- **A cancellation** (`AbortError` or a cancelled `/query` error): nothing is shown.

The form **does not rethrow** the error. Use `onError` for logging and telemetry. To
change the message of a specific status, catch it and throw another error with
`fields`:

```tsx
import { createApiClient, TempestApiError } from 'tempest-react-native-sdk/http';
import { LoginForm } from 'tempest-react-native-sdk/ui';

const api = createApiClient({ baseURL: 'https://api.example.com' });

export function LoginWithErrors() {
  return (
    <LoginForm
      locale="en"
      onSubmit={async (values) => {
        try {
          await api.post('/auth/login', { body: values });
        } catch (error) {
          if (error instanceof TempestApiError && error.status === 401) {
            throw new TempestApiError({
              status: 401,
              detail: 'Wrong email or password.',
              fields: { password: 'Wrong email or password.' },
            });
          }
          throw error;
        }
      }}
      onError={(error) => console.warn('sign-in failed', error)}
      labels={{ error: "We couldn't sign you in right now. Try again." }}
    />
  );
}
```

!!! info "Difference from web"
    The web formats the alert with `describeApiError` (offline, backend `detail`) and
    accepts `errorOptions`. On native the alert shows the messages of undeclared fields or
    `labels.error`; the backend `detail` is not shown on its own.

## The presets

Each preset is an `AuthForm` with schema, fields, texts and links already set. All of them
take the `AuthForm` props (except `beforeSubmit` and `afterSubmit`, which the preset
uses), with optional `schema` and `fields`, plus their own `links` and `labels`.

| Preset | Fields | Default schema | Button (pt-BR / en) | `links` |
| --- | --- | --- | --- | --- |
| `LoginForm` | `email`, `password` | `loginSchema` | "Entrar" / "Sign in" | `forgotPassword`, `signUp` |
| `SignUpForm` | `name`, `email`, `password` (with meter) | `signUpSchema` | "Criar conta" / "Create account" | `signIn` |
| `ForgotPasswordForm` | `email` (with helper text) | `forgotPasswordSchema` | "Enviar link" / "Send link" | `signIn` |
| `ResetPasswordForm` | `password`, `confirmPassword` | `resetPasswordSchema` | "Redefinir senha" / "Reset password" | `signIn` |

Each link renders only when you pass its route.

| Preset | Extra `labels` (besides `divider` and `error`) |
| --- | --- |
| `LoginForm` | `forgotPassword`, `signUpPrompt`, `signUp` |
| `SignUpForm` | `signInPrompt`, `signIn` |
| `ForgotPasswordForm` | `signInPrompt`, `signIn` |
| `ResetPasswordForm` | `signInPrompt`, `signIn`, `hints` |

### `LoginForm`

E-mail and password, a "Forgot your password?" link above the button, the "Don't have an
account? Sign up" line below and the `social` slot for social sign-in buttons. Complete
example in [First step](#first-step-a-sign-in-screen).

### `SignUpForm`

Name (at least 3 characters), e-mail and password with a strength meter, plus the
"Already have an account? Sign in" line. For an extra field, extend the list and the
schema. A terms checkbox:

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
import {
  SIGN_UP_FIELDS,
  SignUpForm,
  signUpSchema,
  type AuthSchema,
  type AuthSchemaIssue,
} from 'tempest-react-native-sdk/ui';

const api = createApiClient({ baseURL: 'https://api.example.com' });

type SignUpWithTerms = { name: string; email: string; password: string; terms: boolean };

const signUpWithTermsSchema: AuthSchema<SignUpWithTerms> = {
  safeParse: (input) => {
    const base = signUpSchema.safeParse(input);
    const accepted = (input as { terms?: unknown }).terms === true;
    const issues: AuthSchemaIssue[] = base.success ? [] : [...base.error.issues];
    if (!accepted) issues.push({ path: ['terms'], message: 'Accept the terms to continue' });
    if (!base.success || !accepted) return { success: false, error: { issues } };
    return { success: true, data: { ...base.data, terms: true } };
  },
};

export function SignUpWithTermsForm() {
  return (
    <SignUpForm
      schema={signUpWithTermsSchema}
      fields={[...SIGN_UP_FIELDS, { name: 'terms', type: 'checkbox', label: 'I have read and accept the terms' }]}
      onSubmit={async (values) => {
        await api.post('/auth/signup', { body: values });
      }}
      links={{ signIn: '/login' }}
    />
  );
}
```

!!! warning "`SIGN_UP_FIELDS` and `signUpSchema` are pt-BR"
    The exported lists and schemas are built once, in pt-BR. In an English app, write
    the fields yourself and build the base schema with `createAuthSchemas` (see
    [In another language](#in-another-language)).

!!! tip "With zod"
    If the app already uses zod, `signUpSchema` is not a zod schema and has no `.extend`.
    Write the whole schema in zod (`z.object({ ... })`) and pass it as `schema`: any object
    with `safeParse` works.

### `ForgotPasswordForm`

Just the e-mail, with the helper "We'll send you a link to create a new password." and
the "Remembered your password? Sign in" line. Complete example in
[The `card` variant](#the-card-variant).

### `ResetPasswordForm`

New password (with meter) and its confirmation. When they differ, the message shows up
**on the confirmation**. `hints` lists requirements above the button. The token from the
link arrives through the route, and the app sends it in `onSubmit`:

```tsx title="src/app/reset-password.tsx"
import { router, useLocalSearchParams } from 'expo-router';

import { createApiClient } from 'tempest-react-native-sdk/http';
import { AuthPage, ResetPasswordForm } from 'tempest-react-native-sdk/ui';

const api = createApiClient({ baseURL: 'https://api.example.com' });

export default function ResetPasswordScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();

  return (
    <AuthPage locale="en" brand="Acme" title="Choose a new password">
      <ResetPasswordForm
        locale="en"
        hints={['At least 8 characters', 'Avoid reusing old passwords']}
        onSubmit={async ({ password }) => {
          await api.post('/auth/reset-password', { body: { token, password } });
          router.replace('/login');
        }}
        links={{ signIn: '/login' }}
      />
    </AuthPage>
  );
}
```

## Exported schemas and field lists

| Symbol | What it is |
| --- | --- |
| `loginSchema` | `{ email, password }`: e-mail trimmed and lower-cased, password of 8+ characters. |
| `signUpSchema` | `{ name, email, password }`: name of 3+ characters (trimmed). |
| `forgotPasswordSchema` | `{ email }`. |
| `resetPasswordSchema` | `{ password, confirmPassword }`: confirmation required and equal to the password. |
| `authEmail(messages?)` | Validator of a bare e-mail (`AuthSchema<string>`). |
| `authPassword(message?)` | Validator of a password of 8+ characters (`AuthSchema<string>`). |
| `createAuthSchemas(source?)` | The four schemas above with the sentences you pass, or in the language of a `TempestLocale`. |
| `createAuthFields(locale)` | The presets' four field lists in the requested language (`AuthFieldLists`). |
| `LOGIN_FIELDS`, `SIGN_UP_FIELDS`, `FORGOT_PASSWORD_FIELDS`, `RESET_PASSWORD_FIELDS` | The presets' field lists, to spread (`...`) and extend. |
| `DEFAULT_AUTH_FORM_LABELS` | Default `{ divider, error }` of `AuthForm`. |

Companion types: `AuthSchema<T>`, `AuthSchemaResult<T>`, `AuthSchemaIssue`,
`AuthSchemaMessages`, `AuthSchemas`, `AuthField`, `AuthFieldType`, `AuthFieldName`,
`AuthFieldRenderProps`, `AuthFormValues`, `AuthFormLabels`, `AuthPresetProps` and each
preset's `*FormProps`, `*FormLabels` and `*FormLinks`.

!!! warning "The exported constants are pt-BR"
    `loginSchema`, `signUpSchema`... and the `LOGIN_FIELDS`... lists are built once, with
    pt-BR sentences. Without `schema`/`fields`, a preset builds its own in the requested
    `locale`; but if you pass an exported constant, its messages stay in pt-BR.

## In another language

Inside an `I18nProvider`, the texts follow its language and the catalog's
`tempest.auth.*` keys (see [i18n](../modules/i18n.md)). With no provider, or to pin a
language, every component takes `locale` (any tag; English for `en`/`en-*`, pt-BR
otherwise). Pass the same value to `AuthPage` (back label) and to the form (labels,
buttons, links and validation messages):

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
import { AuthPage, LoginForm } from 'tempest-react-native-sdk/ui';

const api = createApiClient({ baseURL: 'https://api.example.com' });

export default function SignInScreen() {
  return (
    <AuthPage locale="en" brand="Acme" back="/" title="Welcome back">
      <LoginForm
        locale="en"
        onSubmit={async (values) => {
          await api.post('/auth/login', { body: values });
        }}
        links={{ forgotPassword: '/forgot-password', signUp: '/sign-up' }}
      />
    </AuthPage>
  );
}
```

For a schema in a language outside a form (or in a language the SDK does not ship), use
`createAuthSchemas`:

```tsx
import { createAuthSchemas } from 'tempest-react-native-sdk/ui';

export const { login: englishLogin } = createAuthSchemas({
  emailRequired: 'Enter your email',
  emailInvalid: 'Enter a valid email',
  passwordMin: 'At least 8 characters',
  nameRequired: 'Enter your full name',
  confirmPassword: 'Confirm the new password',
  passwordMismatch: "The passwords don't match",
});
```

!!! info "Resolution order"
    `labels`, `submitLabel` and the fields' `label` win; then the `locale` prop (SDK
    table, no catalog); then the `I18nProvider` catalog's `tempest.auth.*` keys; with no
    provider, pt-BR.

## Link destinations

The presets' `links` and `AuthPage`'s `back` go through an allowlist before they become
navigation: only an **app route** (starting with `/`, but not `//`) and an **`http(s)`
URL** are accepted. Routes go to Expo Router's `router.push`; URLs open in the browser
(`Linking.openURL`).

| What came in | What shows up |
| --- | --- |
| `"/sign-up"`, `"https://account.example.com"` | the link |
| `"javascript:..."`, `"mailto:..."`, `"//host"` in a form link | nothing, as if no route was passed |
| rejected route in `back` with `onClick` | the button, with just `onClick` |
| rejected route in `back` without `onClick` | nothing |

!!! info "Difference from web"
    The web also accepts `mailto:`, `tel:` and `sms:`. On native those schemes are
    rejected; to open e-mail, use `onClick` on `back` or a button of your own.

## `OnboardingScreen`: the intro tour

The steps scroll horizontally, one per page. The screen shows the counter ("1 / 3"), the
skip button, the progress dots and the back and next buttons (next becomes the finish
button on the last step):

```tsx title="src/app/onboarding.tsx"
import { router } from 'expo-router';

import { useUserPreferences } from 'tempest-react-native-sdk';
import { OnboardingScreen, type OnboardingStep } from 'tempest-react-native-sdk/screens';

const steps: OnboardingStep[] = [
  { id: 'welcome', badge: 'New', title: 'Welcome to Acme', description: 'Organize your tasks in one place.' },
  { id: 'sync', title: 'Sync everything', description: 'Your data is saved on the device and in the cloud.' },
  { id: 'start', title: 'Ready to start', description: 'Create your first task in seconds.' },
];

export default function OnboardingRoute() {
  const { completeOnboarding } = useUserPreferences();

  const finish = async () => {
    try {
      await completeOnboarding();
    } finally {
      router.replace('/');
    }
  };

  return (
    <OnboardingScreen
      steps={steps}
      onComplete={() => void finish()}
      onSkip={() => void finish()}
      nextLabel="Next"
      backLabel="Back"
      skipLabel="Skip"
      finishLabel="Let's go"
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `steps` | `OnboardingStep[]` | — | The steps. An empty list renders nothing. |
| `onComplete` | `() => void` | — | Called by the last step's button. |
| `onSkip` | `() => void` | — | Shows the skip button (except on the last step) and is called on press. |
| `nextLabel` | `string` | `'Próximo'` | Next button. |
| `backLabel` | `string` | `'Voltar'` | Back button (hidden on the first step). |
| `skipLabel` | `string` | `'Pular'` | Skip button. |
| `finishLabel` | `string` | `'Começar'` | Last step's button. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Language of the buttons and the `StepIndicator` (`tempest.onboarding.*`). English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |

!!! warning "Defaults are pt-BR"
    Pass all four labels in an English app, as in the example.

`OnboardingStep`:

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` | Unique key of the step. |
| `badge` | `string` | Badge above the title (optional). |
| `title` | `string` | Title. |
| `description` | `string` | Text under the title. |
| `illustration` | `ReactNode` | Illustration above the text (optional). |

!!! warning "`completeOnboarding` can fail"
    `completeOnboarding` (from `useUserPreferences`) rejects when storage fails. The flag
    stays `true` for the session, so navigate in `finally`, as in the example, so the user
    is never stuck on the tour. See [Preferences](../tutorial/preferences.md).

With a single step, the counter and the dots disappear and swiping is off.

### `OnboardingSlide` and `StepIndicator`

The screen's pieces, to build your own tour. `StepIndicator` shows one dot per step; with
`onSelectStep`, each dot becomes a button that jumps to its step:

```tsx
import { useState } from 'react';
import { View } from 'react-native';

import { OnboardingSlide, StepIndicator, type OnboardingStep } from 'tempest-react-native-sdk/screens';

const steps: OnboardingStep[] = [
  { id: 'a', title: 'Step one', description: 'Start here.' },
  { id: 'b', title: 'Step two', description: 'Then this.' },
];

export function CustomOnboarding() {
  const [index, setIndex] = useState(0);

  return (
    <View style={{ flex: 1, gap: 24 }}>
      <OnboardingSlide step={steps[index]} isActive />
      <StepIndicator total={steps.length} currentIndex={index} onSelectStep={setIndex} />
    </View>
  );
}
```

| `OnboardingSlide` | Type | Default | Description |
| --- | --- | --- | --- |
| `step` | `OnboardingStep` | — | The step to draw. |
| `width` | `number` | — | Fixed slide width (used by the pager). |
| `isActive` | `boolean` | `false` | Becomes `accessibilityState.selected`. |

| `StepIndicator` | Type | Default | Description |
| --- | --- | --- | --- |
| `total` | `number` | — | Number of steps. `0` or less renders nothing. |
| `currentIndex` | `number` | — | Current step (clamped to the valid range). |
| `onSelectStep` | `(index: number) => void` | — | Makes the dots pressable. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Language of the accessibility labels. English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. |

!!! info "Accessibility"
    `StepIndicator` is a `progressbar` with a `now`/`max` value. Its labels ("Step 1 of
    3", "Go to step 2") come from `tempest.onboarding.progress` and `.goTo`.

## `HomeShellScreen`: the home screen

A greeting with the avatar and name of the stored profile, a badge with the app name, a
grid of **quick actions** and your content below:

```tsx title="src/app/(tabs)/index.tsx"
import { router } from 'expo-router';

import { HomeShellScreen, QuickActionCard, type HomeQuickAction } from 'tempest-react-native-sdk/screens';

const quickActions: HomeQuickAction[] = [
  { id: 'new', title: 'New task', subtitle: 'Jot something down', onPress: () => router.push('/') },
  { id: 'inbox', title: 'Inbox', subtitle: '3 pending', badge: '3' },
];

export default function HomeScreen() {
  return (
    <HomeShellScreen appName="Acme" subtitle="What are we doing today?" quickActions={quickActions}>
      <QuickActionCard
        title="Reports"
        subtitle="See the weekly summary"
        badge="New"
        onPress={() => router.push('/')}
      />
    </HomeShellScreen>
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `appName` | `string` | `'Tempest SDK'` | Badge text above the greeting. |
| `subtitle` | `string` | "Explore recursos, componentes e preferências do aplicativo." | Line under the greeting. An empty string hides it. |
| `greetingLabel` | `string` | "Olá, {name}" | Greeting; `{name}` becomes the profile name. |
| `quickActionsLabel` | `string` | "Ações rápidas" | Title of the actions section. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Language of the subtitle, greeting and title (`tempest.homeShell.*`). English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `quickActions` | `HomeQuickAction[]` | — | Cards of the quick actions section. |
| `headerRight` | `ReactNode` | — | Content to the right of the greeting (e.g. a notifications button). |
| `children` | `ReactNode` | — | Content below the actions. |

!!! warning "Pass `appName` and `subtitle`"
    The defaults talk about the SDK itself ("Tempest SDK", "Explore recursos,
    componentes..."). `appName` does not change with the language: it is the demo brand.
    The greeting and the "Quick actions" heading follow the language
    (`tempest.homeShell.*`).

!!! info "Needs the preferences provider"
    `HomeShellScreen`, `SettingsShellScreen` and `EditProfileModal` read the profile from
    `useUserPreferences`. `AppProviders` (or `TempestProvider`) already mounts
    `UserPreferencesProvider`; outside it, the screen throws
    `useUserPreferences must be used within a UserPreferencesProvider`.

### `QuickActionCard`

An action card: icon and badge at the top, title and subtitle (two lines each). With
`onPress` it becomes an accessible button named after the title; without it, a static
card.

`HomeQuickAction` (and the `QuickActionCard` props, which swap `id` for `style` and
`testID`):

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` | Key of the card in the grid (`HomeQuickAction` only). |
| `title` | `string` | Title. |
| `subtitle` | `string` | Supporting text. |
| `badge` | `string` | Corner badge. |
| `icon` | `ReactNode` | Corner icon. |
| `onPress` | `() => void` | Action on press. |

## `SettingsShellScreen`: the settings screen

A complete settings screen: profile card (which opens `EditProfileModal`), a theme picker
saved on the device (light, dark, system), your sections, "replay the intro" and the app
version:

```tsx title="src/app/(tabs)/settings.tsx"
import { router } from 'expo-router';

import { SettingsShellScreen } from 'tempest-react-native-sdk/screens';
import { ListSection, ListTile } from 'tempest-react-native-sdk/ui';

export default function SettingsRoute() {
  return (
    <SettingsShellScreen
      title="Settings"
      subtitle="Manage your profile and preferences."
      appVersion="2.4.0"
      onReplayOnboarding={() => router.replace('/onboarding')}
      extraSections={
        <ListSection title="Account">
          <ListTile title="Plan" value="Pro" />
        </ListSection>
      }
      footerNote="Acme · made with care"
    />
  );
}
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | `'Configurações'` | Screen title. |
| `subtitle` | `string` | "Gerencie seu perfil, aparência e preferências do aplicativo." | Text under the title. |
| `appVersion` | `string` | `'1.0.0'` | Version in the "Aplicativo" section (gets a `v` prefix when missing). |
| `extraSections` | `ReactNode` | — | Your sections, between "Aparência" and "Aplicativo". |
| `onReplayOnboarding` | `() => void` | — | Called after the intro flag was reset successfully. Navigate to the tour here. |
| `footerNote` | `string` | — | Caption at the bottom of the screen. |
| `labels` | `Partial<SettingsShellLabels>` | — | Section and row titles, theme options and error messages (`appearance`, `theme`, `themeLight`, `themeDark`, `themeSystem`, `app`, `replay`, `replayHint`, `version`, `themeError`, `replayError`). |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Language of the default texts (`tempest.settingsShell.*`); passed on to `UserProfileCard` and `EditProfileModal`. English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |

!!! tip "Storage failures"
    Changing the theme and resetting the intro write to the device. If the write fails,
    the provider rolls the change back and the screen shows an `ErrorText` under the
    section that failed; `onReplayOnboarding` only runs when the write succeeded.

!!! tip "The real app version"
    `appVersion` reads nothing on its own. Use `Constants.expoConfig?.version` from
    `expo-constants` (or `nativeApplicationVersion` from `expo-application`).

The section and row titles ("Appearance", "App theme", "Replay the intro",
"Version") follow the language (`tempest.settingsShell.*`); override them in `labels`.

### `SettingsScreen`

`SettingsScreen` (no props) is `SettingsShellScreen` preconfigured as in the SDK demo app:
version from `expo-constants`, an "SDK" section with the package name and the active
theme, and "replay the intro" going to `/onboarding`. In your own app, prefer
`SettingsShellScreen` with your sections.

### `UserProfileCard` and `EditProfileModal`

The two profile pieces of the settings screen, to use on another screen:

```tsx
import { useState } from 'react';
import { View } from 'react-native';

import { useUserPreferences } from 'tempest-react-native-sdk';
import { EditProfileModal, UserProfileCard } from 'tempest-react-native-sdk/screens';

export function ProfileSection() {
  const { userProfile } = useUserPreferences();
  const [editing, setEditing] = useState(false);

  return (
    <View style={{ padding: 16 }}>
      <UserProfileCard profile={userProfile} actionLabel="Edit" onPress={() => setEditing(true)} />
      <EditProfileModal visible={editing} onClose={() => setEditing(false)} />
    </View>
  );
}
```

| `UserProfileCard` | Type | Default | Description |
| --- | --- | --- | --- |
| `profile` | `UserProfile` | — | `{ displayName, email?, avatarUri? }`. Without an e-mail it shows "Toque para configurar seu perfil". |
| `onPress` | `() => void` | — | Makes the card a button and shows the action badge. |
| `actionLabel` | `string` | `'Editar'` | Badge text. |
| `hintLabel` | `string` | "Toque para configurar seu perfil" | Line shown without an e-mail. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Language of the default texts (`tempest.userProfileCard.*`). English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `style` | `StyleProp<ViewStyle>` | — | Card style. |
| `testID` | `string` | — | Test ID. |

| `EditProfileModal` | Type | Description |
| --- | --- | --- |
| `visible` | `boolean` | Opens the sheet. |
| `onClose` | `() => void` | Called on cancel, on tapping outside and after a successful save. |
| `labels` | `Partial<EditProfileLabels>` | Title, subtitle, buttons, field labels and placeholders and the `nameRequired`/`saveError` messages (`tempest.editProfile.*`). |
| `locale` | `TempestLocale` | Language of the default texts; without it, the `I18nProvider`'s, else pt-BR. |

`EditProfileModal` is a bottom sheet with Name (required) and E-mail, labeled in pt-BR.
When it opens, the form reloads the stored profile. "Salvar" trims the texts, writes
them with `updateProfile` (an empty e-mail becomes `undefined`) and closes.

!!! info "When saving the profile fails"
    If `updateProfile` rejects (storage full, permission revoked), the sheet stays open
    with the draft intact and an `ErrorText` reads "Não foi possível salvar o perfil."
    (pt-BR, like the rest of the sheet). The message clears on the next save attempt or
    when the sheet reopens.

## Recap

- `AuthPage` is the shell: `split` (colored top + sheet on phones, half and half from
  `breakpoint` on) or `card`. `aside.background` is a color only.
- `AuthForm` builds the form from `fields` + `schema` (any `safeParse`); the `LoginForm`,
  `SignUpForm`, `ForgotPasswordForm` and `ResetPasswordForm` presets bring everything.
- Throw a `TempestApiError` with `fields` in `onSubmit` to mark fields; the rest goes to
  the alert. The form does not rethrow: use `onError`.
- The texts follow the `I18nProvider` (`tempest.auth.*` keys); `locale="en"` pins English; `createAuthSchemas` builds schemas
  in any language.
- Links and `back` accept only `/...` routes and `http(s)`.
- `OnboardingScreen`, `HomeShellScreen` and `SettingsShellScreen` (from `/screens`) are
  complete screens wired to `useUserPreferences`; their fixed texts are pt-BR.
- Status screens and `ProfilePage`: [Ready-made pages](../tutorial/pages.md).
