# Telas de app prontas

Login, cadastro, "esqueci a senha", "nova senha", apresentação inicial, início e ajustes
são as primeiras telas de quase todo app, e as mais copiadas de um projeto para o outro.
Esta página mostra os componentes que substituem esse trabalho:

- **`AuthPage`**: a casca da tela de autenticação (marca, título, botão voltar e o layout
  responsivo).
- **`AuthForm`**: o formulário gerado a partir de uma **lista de campos** e de um schema,
  com quatro presets prontos: `LoginForm`, `SignUpForm`, `ForgotPasswordForm` e
  `ResetPasswordForm`.
- **`OnboardingScreen`**, **`HomeShellScreen`** e **`SettingsShellScreen`**: telas
  completas de apresentação, início e ajustes, com as peças que elas usam
  (`OnboardingSlide`, `StepIndicator`, `QuickActionCard`, `UserProfileCard`,
  `EditProfileModal`).

O app passa só o que é dele: a marca, os campos e o que acontece no envio. 🚀

| Componente | Subpath |
| --- | --- |
| `AuthPage`, `AuthForm`, presets, schemas e listas de campos | `tempest-react-native-sdk/ui` |
| `OnboardingScreen`, `HomeShellScreen`, `SettingsShellScreen` e peças | `tempest-react-native-sdk/screens` |

As telas de estado (`StatusPage`, `NotFoundPage`, `ErrorPage`, `PermissionPage`,
`ForceUpdatePage`, `MaintenancePage`) e o `ProfilePage` estão no tutorial
[Páginas prontas](../tutorial/pages.md); esta página não as repete.

!!! info "O que fica no app"
    Redirecionar depois do login, guardar a sessão, mostrar um toast, chamar a API: tudo
    isso continua no `onSubmit` do app. Os componentes desenham a tela e devolvem os
    valores validados; não sabem nada do seu backend.

## Instalação

O `/ui` não pede nada além das dependências da raiz do SDK. O `/screens` importa, logo
ao carregar, o Reanimated (a folha do `EditProfileModal`) e o `expo-constants` (o
`SettingsScreen`):

```bash
npx expo install react-native-reanimated react-native-worklets expo-constants
```

!!! tip "As outras peers do `/screens`"
    A tabela de peers da [instalação](../installation.md) lista também `expo-application`,
    `expo-updates`, `expo-camera`, `expo-audio`, `expo-location` e `expo-notifications`.
    Elas são carregadas sob demanda pelas páginas do
    [tutorial](../tutorial/pages.md) (`ForceUpdatePage`, `PermissionPage`): instale só a
    que a página que você usa pede.

## Primeiro passo: uma tela de login

Uma tela de login completa, com layout, validação, link de "esqueceu a senha" e de
cadastro:

```tsx title="src/app/login.tsx"
import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform } from 'react-native';

import { createApiClient } from 'tempest-react-native-sdk/http';
import { AuthPage, LoginForm } from 'tempest-react-native-sdk/ui';

const api = createApiClient({ baseURL: 'https://api.exemplo.com' });

export default function LoginScreen() {
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <AuthPage brand="Acme" back="/" title="Bem-vindo!" subtitle="Entre com sua conta para continuar">
        <LoginForm
          onSubmit={async (values) => {
            await api.post('/auth/login', { body: values });
            router.replace('/');
          }}
          links={{ forgotPassword: '/recuperar-senha', signUp: '/cadastro' }}
        />
      </AuthPage>
    </KeyboardAvoidingView>
  );
}
```

Pedaço por pedaço:

- **`<AuthPage>`** desenha a tela. Em janela com menos de 768 dp de largura: topo na cor
  de destaque do tema com o botão "Voltar" e a marca, e uma folha com cantos superiores
  arredondados segurando o formulário (com rolagem). A partir de 768 dp (tablet, web):
  painel da marca à esquerda, formulário à direita, metade/metade.
- **`back="/"`** vira um botão "Voltar" que navega com o Expo Router.
- **`title`** recebe `role="heading"`; **`subtitle`** é a linha embaixo dele.
- **`<LoginForm>`** traz os campos de e-mail e senha, o schema (`loginSchema`), o botão
  "Entrar", o link "Esqueceu a senha?" acima do botão e a linha "Não tem uma conta?
  Cadastre-se" embaixo.
- **`onSubmit`** recebe os valores **já validados**: o e-mail chega aparado e em
  minúsculas. Enquanto a promise roda, o botão fica desabilitado e anuncia
  `busy` para leitores de tela.

!!! tip "Teclado"
    O `AuthPage` acompanha rotação e redimensionamento (`useWindowDimensions`), mas não
    sobe o conteúdo quando o teclado abre. Envolva a tela em `KeyboardAvoidingView`,
    como no exemplo, quando o formulário fica na parte de baixo.

## `AuthPage`: a casca

```tsx
import { router } from 'expo-router';
import { Text } from 'react-native';

import { createApiClient } from 'tempest-react-native-sdk/http';
import { AuthPage, SignUpForm } from 'tempest-react-native-sdk/ui';

const api = createApiClient({ baseURL: 'https://api.exemplo.com' });

export default function SignUpScreen() {
  return (
    <AuthPage
      brand={<Text style={{ fontSize: 32, fontWeight: '700', color: '#fff' }}>Acme</Text>}
      title="Crie sua conta"
      aside={{
        background: '#1e3a8a',
        color: '#ffffff',
        content: 'Tudo o que seu time precisa, num app só.',
      }}
      breakpoint={600}
      back={{ label: 'Início', onClick: () => router.back() }}
      footer="Ao continuar você aceita os termos de uso.">
      <SignUpForm
        onSubmit={async (values) => {
          await api.post('/auth/signup', { body: values });
        }}
        links={{ signIn: '/login' }}
      />
    </AuthPage>
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `brand` | `ReactNode` | — | Marca no painel colorido (ou no topo do cartão em `variant="card"`). Texto solto vira `Text`. |
| `title` | `ReactNode` | — | Título da tela, com `role="heading"`. |
| `subtitle` | `ReactNode` | — | Linha abaixo do título. |
| `aside` | `AuthPageAside` | — | Painel da marca: `background` (cor), `color` (cor do texto) e `content` (conteúdo extra). |
| `variant` | `'split' \| 'card'` | `'split'` | `split`: topo colorido + folha no celular, metade/metade a partir de `breakpoint`. `card`: um cartão centralizado, sem painel. |
| `breakpoint` | `number` | `768` | Largura da janela, em dp, em que `split` vira duas colunas. |
| `back` | `string \| AuthPageBackAction` | — | Rota (ou URL `http(s)`) do botão voltar, ou um objeto `{ to?, label?, onClick? }`. |
| `footer` | `ReactNode` | — | Rodapé abaixo do formulário. |
| `headingLevel` | `1` a `6` | `1` | Nível do título (vira `aria-level`). |
| `as` | `'main' \| 'div'` | `'main'` | `main` define `role="main"`; `div` não define landmark (use quando a tela já tem um). |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma do rótulo padrão do botão voltar (`tempest.auth.back`). Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `children` | `ReactNode` | — | O formulário. Texto solto vira `Text`. |

O `AuthPage` aceita também as props de `View` (`style`, `testID`...).

!!! info "Diferença do web"
    `aside.background` precisa ser uma **cor**: gradiente e imagem não são
    `backgroundColor` no React Native. Para uma imagem de fundo, coloque um `Image` em
    `aside.content`. O padrão é a cor de destaque do tema (`accent`).

### A variante `card`

Sem painel colorido: um cartão centralizado com a marca no topo e o botão voltar acima
dele. Boa para telas secundárias, como a recuperação de senha:

```tsx
import { router } from 'expo-router';

import { createApiClient } from 'tempest-react-native-sdk/http';
import { AuthPage, ForgotPasswordForm } from 'tempest-react-native-sdk/ui';

const api = createApiClient({ baseURL: 'https://api.exemplo.com' });

export default function ForgotPasswordScreen() {
  return (
    <AuthPage variant="card" brand="Acme" title="Recuperar senha" back="/login">
      <ForgotPasswordForm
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

### O botão voltar

`back` aceita uma string (a rota) ou um `AuthPageBackAction`:

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `to` | `string` | Rota do Expo Router (`/login`) ou URL `http(s)`, aberta no navegador. |
| `label` | `string` | Texto visível e nome acessível. Padrão "Voltar" / "Back". |
| `onClick` | `() => void` | Chamado ao tocar, sozinho ou junto com `to` (o nome vem da API web). |

## `AuthForm`: o formulário a partir de uma lista

Cada preset é um `AuthForm` com schema, campos e textos prontos. Quando nenhum preset
serve, use o `AuthForm` direto. Um login por link mágico, só com e-mail:

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
import { AuthForm, authEmail, type AuthSchema } from 'tempest-react-native-sdk/ui';

const api = createApiClient({ baseURL: 'https://api.exemplo.com' });
const emailOnly = authEmail();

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
      schema={magicLinkSchema}
      fields={[{ name: 'email', type: 'email', label: 'E-mail', placeholder: 'voce@exemplo.com' }]}
      submitLabel="Receber link de acesso"
      onSubmit={async (values) => {
        await api.post('/auth/magic-link', { body: values });
      }}
    />
  );
}
```

### O schema: qualquer `safeParse`

`schema` é um `AuthSchema<T>`: qualquer objeto com um `safeParse(input)` no formato do
zod (`{ success: true, data }` ou `{ success: false, error: { issues } }`). Um schema zod
serve sem mudança; o SDK não depende do zod e traz validadores próprios com o mesmo
contrato.

O formulário usa o **primeiro item de `path`** de cada `issue` como nome do campo que
recebe a mensagem. Por isso, no exemplo acima, a mensagem do `authEmail` (que valida um
valor solto, com `path: []`) é reposicionada em `['email']`.

!!! info "Diferença do web"
    No web o `AuthForm` usa react-hook-form + zod. No nativo a validação é do próprio SDK:
    roda no envio e, depois do primeiro envio, a cada mudança. Não há `errorOptions`
    (`describeApiError`) e o primeiro campo com erro não recebe foco.

### Props

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `schema` | `AuthSchema<T>` | — | Valida os valores e define o tipo que `onSubmit` recebe. |
| `fields` | `readonly AuthField[]` | — | Os campos, na ordem em que aparecem. `name` precisa ser uma chave do schema. |
| `onSubmit` | `(values: T) => Promise<void> \| void` | — | Recebe os valores validados. Lance um erro para falhar (veja [Erros do servidor](#erros-do-servidor)). |
| `submitLabel` | `string` | "Enviar" | Texto do botão. |
| `defaultValues` | `Partial<Record<campo, unknown>>` | — | Valores iniciais. Os ausentes começam como `""` (`false` em `checkbox`). |
| `beforeSubmit` | `ReactNode` | — | Conteúdo acima do botão. Texto solto vira `Text`. |
| `afterSubmit` | `ReactNode` | — | Conteúdo abaixo do formulário. |
| `social` | `ReactNode` | — | Botões de login social, abaixo de um divisor com `labels.divider`. |
| `labels` | `Partial<AuthFormLabels>` | — | `divider` ("ou") e `error` (frase do alerta genérico). |
| `onError` | `(error: unknown) => void` | — | Recebe todo erro lançado por `onSubmit`, depois de exibido. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma dos textos padrão (`tempest.auth.*`). Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

### Os campos: `AuthField`

| Campo | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `name` | `string` | — | Chave do valor no schema. |
| `label` | `ReactNode` | — | Rótulo visível. Conteúdo rico funciona em `checkbox`; nos outros, prefira texto. |
| `type` | `AuthFieldType` | `'text'` | Controle usado (tabela abaixo). |
| `placeholder` | `string` | — | Texto de exemplo. |
| `autoComplete` | `string` | por tipo | `email`, `current-password` e `tel` por padrão nos tipos correspondentes. |
| `helperText` | `ReactNode` | — | Ajuda abaixo do campo, trocada pelo erro quando há um. |
| `required` | `boolean` | — | Marca o campo como obrigatório no rótulo. A regra fica no schema. |
| `showStrength` | `boolean` | — | Só `password`: mostra o medidor de força. |
| `length` | `number` | `6` | Só `pin`: número de casas. |
| `render` | `(props: AuthFieldRenderProps) => ReactNode` | — | Desenha o controle você mesmo. |

| `type` | Controle | Teclado |
| --- | --- | --- |
| `text` | `Input` | padrão |
| `email` | `Input`, sem capitalização automática | `email-address` |
| `password` | `PasswordInput` (com olho; medidor com `showStrength`) | padrão |
| `phone`, `cpf`, `cnpj` | `Input` com a máscara do SDK aplicada ao digitar | `number-pad` |
| `checkbox` | `Checkbox` (valor `boolean`) | — |
| `pin` | `PinInput` (numérico por padrão) | `number-pad` |

!!! info "Diferença do web"
    `phone`, `cpf` e `cnpj` usam o `Input` com as máscaras de `/utils`; os inputs
    mascarados do web não existem como componentes no nativo.

### Um campo que nenhum tipo cobre: `render`

`render` recebe `field` (`name`, `value`, `onChange(value)`, `onBlur`), `fieldState`
(`invalid` e `error`), o `error` já resolvido e o próprio `config`:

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

const api = createApiClient({ baseURL: 'https://api.exemplo.com' });
const emailOnly = authEmail();

type Account = { email: string; kind: string };

const accountSchema: AuthSchema<Account> = {
  safeParse: (input) => {
    const values = (input ?? {}) as { email?: unknown; kind?: unknown };
    const email = emailOnly.safeParse(values.email);
    const issues: AuthSchemaIssue[] = email.success
      ? []
      : email.error.issues.map((issue) => ({ ...issue, path: ['email'] }));
    if (values.kind !== 'pf' && values.kind !== 'pj') {
      issues.push({ path: ['kind'], message: 'Escolha o tipo de conta' });
    }
    if (!email.success || issues.length > 0) return { success: false, error: { issues } };
    return { success: true, data: { email: email.data, kind: String(values.kind) } };
  },
};

const accountFields: AuthField<keyof Account>[] = [
  {
    name: 'kind',
    label: 'Tipo de conta',
    render: ({ field, error }) => (
      <View style={{ gap: 6 }}>
        <SegmentedControl
          value={String(field.value || 'pf')}
          onChange={field.onChange}
          options={[
            { value: 'pf', label: 'Pessoa física' },
            { value: 'pj', label: 'Empresa' },
          ]}
        />
        {error ? <Text style={{ color: '#dc2626' }}>{error}</Text> : null}
      </View>
    ),
  },
  { name: 'email', type: 'email', label: 'E-mail' },
];

export function AccountForm() {
  return (
    <AuthForm
      schema={accountSchema}
      fields={accountFields}
      defaultValues={{ kind: 'pf' }}
      submitLabel="Continuar"
      onSubmit={async (values) => {
        await api.post('/accounts', { body: values });
      }}
    />
  );
}
```

!!! info "Diferença do web"
    No web, `field` é o do react-hook-form (com `ref`). No nativo é uma ligação do
    próprio SDK, sem `ref`, e o `onBlur` não faz nada: a validação não depende de
    perda de foco.

### Erros do servidor

Lance o erro dentro do `onSubmit` e o formulário mostra:

- **Erro com mapa `fields`** (o `TempestApiError` de um 422 do FastAPI, já parseado pelo
  cliente de `tempest-react-native-sdk/http`): cada mensagem vai para o campo de mesmo
  nome. **Só nomes declarados em `fields`** são marcados; mensagens de campos que a tela
  não mostra vão para o alerta acima do formulário.
- **Qualquer outro erro**: um `Alert` acima dos campos com `labels.error` ("Não foi
  possível concluir agora. Tente de novo.").
- **Cancelamento** (`AbortError` ou erro cancelado do `/query`): nada aparece.

O formulário **não relança** o erro. Use `onError` para log e telemetria. Para trocar a
mensagem de um status específico, capture e lance outro erro com `fields`:

```tsx
import { createApiClient, TempestApiError } from 'tempest-react-native-sdk/http';
import { LoginForm } from 'tempest-react-native-sdk/ui';

const api = createApiClient({ baseURL: 'https://api.exemplo.com' });

export function LoginWithErrors() {
  return (
    <LoginForm
      onSubmit={async (values) => {
        try {
          await api.post('/auth/login', { body: values });
        } catch (error) {
          if (error instanceof TempestApiError && error.status === 401) {
            throw new TempestApiError({
              status: 401,
              detail: 'E-mail ou senha inválidos.',
              fields: { password: 'E-mail ou senha inválidos.' },
            });
          }
          throw error;
        }
      }}
      onError={(error) => console.warn('login falhou', error)}
      labels={{ error: 'Não deu para entrar agora. Tente de novo.' }}
    />
  );
}
```

!!! info "Diferença do web"
    O web formata o alerta com `describeApiError` (sem conexão, `detail` do backend) e
    aceita `errorOptions`. No nativo o alerta mostra as mensagens de campos não
    declarados ou `labels.error`; o `detail` do backend não aparece sozinho.

## Os presets

Cada preset é um `AuthForm` com schema, campos, textos e links prontos. Todos aceitam as
props do `AuthForm` (menos `beforeSubmit` e `afterSubmit`, que o preset ocupa), com
`schema` e `fields` opcionais, mais `links` e `labels` próprios.

| Preset | Campos | Schema padrão | Botão | `links` |
| --- | --- | --- | --- | --- |
| `LoginForm` | `email`, `password` | `loginSchema` | "Entrar" | `forgotPassword`, `signUp` |
| `SignUpForm` | `name`, `email`, `password` (com medidor) | `signUpSchema` | "Criar conta" | `signIn` |
| `ForgotPasswordForm` | `email` (com texto de ajuda) | `forgotPasswordSchema` | "Enviar link" | `signIn` |
| `ResetPasswordForm` | `password`, `confirmPassword` | `resetPasswordSchema` | "Redefinir senha" | `signIn` |

Cada link só aparece quando você passa a rota.

| Preset | `labels` extras (além de `divider` e `error`) |
| --- | --- |
| `LoginForm` | `forgotPassword`, `signUpPrompt`, `signUp` |
| `SignUpForm` | `signInPrompt`, `signIn` |
| `ForgotPasswordForm` | `signInPrompt`, `signIn` |
| `ResetPasswordForm` | `signInPrompt`, `signIn`, `hints` |

### `LoginForm`

E-mail e senha, link "Esqueceu a senha?" acima do botão, linha "Não tem uma conta?
Cadastre-se" embaixo e o espaço `social` para botões de login social. Exemplo completo em
[Primeiro passo](#primeiro-passo-uma-tela-de-login).

### `SignUpForm`

Nome (mínimo de 3 caracteres), e-mail e senha com medidor de força, mais a linha "Já tem
uma conta? Entrar". Para um campo a mais, estenda a lista e o schema. Um aceite de termos:

```tsx
import { createApiClient } from 'tempest-react-native-sdk/http';
import {
  SIGN_UP_FIELDS,
  SignUpForm,
  signUpSchema,
  type AuthSchema,
  type AuthSchemaIssue,
} from 'tempest-react-native-sdk/ui';

const api = createApiClient({ baseURL: 'https://api.exemplo.com' });

type SignUpWithTerms = { name: string; email: string; password: string; terms: boolean };

const signUpWithTermsSchema: AuthSchema<SignUpWithTerms> = {
  safeParse: (input) => {
    const base = signUpSchema.safeParse(input);
    const accepted = (input as { terms?: unknown }).terms === true;
    const issues: AuthSchemaIssue[] = base.success ? [] : [...base.error.issues];
    if (!accepted) issues.push({ path: ['terms'], message: 'Aceite os termos para continuar' });
    if (!base.success || !accepted) return { success: false, error: { issues } };
    return { success: true, data: { ...base.data, terms: true } };
  },
};

export function SignUpWithTermsForm() {
  return (
    <SignUpForm
      schema={signUpWithTermsSchema}
      fields={[...SIGN_UP_FIELDS, { name: 'terms', type: 'checkbox', label: 'Li e aceito os termos de uso' }]}
      onSubmit={async (values) => {
        await api.post('/auth/signup', { body: values });
      }}
      links={{ signIn: '/login' }}
    />
  );
}
```

!!! tip "Com zod"
    Se o app já usa zod, `signUpSchema` não é um schema zod e não tem `.extend`. Escreva
    o schema inteiro em zod (`z.object({ ... })`) e passe-o em `schema`: qualquer objeto
    com `safeParse` serve.

### `ForgotPasswordForm`

Só o e-mail, com a ajuda "Enviaremos um link para você criar uma nova senha." e a linha
"Lembrou a senha? Entrar". Exemplo completo em [A variante `card`](#a-variante-card).

### `ResetPasswordForm`

Nova senha (com medidor) e confirmação. Quando as duas não coincidem, a mensagem aparece
**na confirmação**. `hints` lista requisitos acima do botão. O token do link chega pela
rota e é o app que o envia, no `onSubmit`:

```tsx title="src/app/nova-senha.tsx"
import { router, useLocalSearchParams } from 'expo-router';

import { createApiClient } from 'tempest-react-native-sdk/http';
import { AuthPage, ResetPasswordForm } from 'tempest-react-native-sdk/ui';

const api = createApiClient({ baseURL: 'https://api.exemplo.com' });

export default function ResetPasswordScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();

  return (
    <AuthPage brand="Acme" title="Crie uma nova senha">
      <ResetPasswordForm
        hints={['Pelo menos 8 caracteres', 'Evite repetir senhas antigas']}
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

## Schemas e listas de campos exportados

| Símbolo | O que é |
| --- | --- |
| `loginSchema` | `{ email, password }`: e-mail aparado e em minúsculas, senha com 8+ caracteres. |
| `signUpSchema` | `{ name, email, password }`: nome com 3+ caracteres (aparado). |
| `forgotPasswordSchema` | `{ email }`. |
| `resetPasswordSchema` | `{ password, confirmPassword }`: confirmação obrigatória e igual à senha. |
| `authEmail(messages?)` | Validador de um e-mail solto (`AuthSchema<string>`). |
| `authPassword(message?)` | Validador de uma senha de 8+ caracteres (`AuthSchema<string>`). |
| `createAuthSchemas(source?)` | Os quatro schemas acima com as frases que você passar, ou no idioma de um `TempestLocale`. |
| `createAuthFields(locale)` | As quatro listas de campos dos presets no idioma pedido (`AuthFieldLists`). |
| `LOGIN_FIELDS`, `SIGN_UP_FIELDS`, `FORGOT_PASSWORD_FIELDS`, `RESET_PASSWORD_FIELDS` | As listas de campos dos presets, para espalhar (`...`) e estender. |
| `DEFAULT_AUTH_FORM_LABELS` | `{ divider, error }` padrão do `AuthForm`. |

Tipos que acompanham: `AuthSchema<T>`, `AuthSchemaResult<T>`, `AuthSchemaIssue`,
`AuthSchemaMessages`, `AuthSchemas`, `AuthField`, `AuthFieldType`, `AuthFieldName`,
`AuthFieldRenderProps`, `AuthFormValues`, `AuthFormLabels`, `AuthPresetProps` e os
`*FormProps`, `*FormLabels` e `*FormLinks` de cada preset.

!!! warning "As constantes exportadas estão em pt-BR"
    `loginSchema`, `signUpSchema`... e as listas `LOGIN_FIELDS`... são criadas uma vez,
    com as frases em pt-BR. Sem `schema`/`fields`, o preset monta os dele no `locale`
    pedido; mas, se você passar uma constante exportada, as mensagens dela continuam em
    pt-BR.

## Em outro idioma

Dentro de um `I18nProvider`, os textos seguem o idioma dele e as chaves `tempest.auth.*`
do catálogo (veja [i18n](../modules/i18n.md)). Sem provider, ou para fixar um idioma, cada
componente recebe `locale` (qualquer tag; inglês para `en`/`en-*`, pt-BR para o resto).
Passe o mesmo valor no `AuthPage` (rótulo do voltar) e no formulário (rótulos, botões,
links e mensagens de validação):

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

Para um schema num idioma fora de um formulário (ou num idioma que o SDK não traz), use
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

!!! info "Ordem de resolução"
    `labels`, `submitLabel` e os `label` dos campos vencem; depois vem a prop `locale`
    (tabela do SDK, sem catálogo); depois as chaves `tempest.auth.*` do catálogo do
    `I18nProvider`; sem provider, pt-BR.

## Destinos dos links

Os `links` dos presets e o `back` do `AuthPage` passam por uma lista antes de virar
navegação: só **rota do app** (começando com `/`, mas não `//`) e **URL `http(s)`** são
aceitas. Rotas vão para `router.push` do Expo Router; URLs abrem no navegador
(`Linking.openURL`).

| O que chegou | O que aparece |
| --- | --- |
| `"/cadastro"`, `"https://conta.exemplo.com"` | o link |
| `"javascript:..."`, `"mailto:..."`, `"//host"` num link do formulário | nada, como se a rota não tivesse sido passada |
| rota rejeitada no `back` com `onClick` | o botão, só com o `onClick` |
| rota rejeitada no `back` sem `onClick` | nada |

!!! info "Diferença do web"
    O web também aceita `mailto:`, `tel:` e `sms:`. No nativo esses esquemas são
    recusados; para abrir o e-mail, use `onClick` no `back` ou um botão seu.

## `OnboardingScreen`: a apresentação inicial

Os passos rolam na horizontal, um por página. A tela mostra o contador ("1 / 3"), o
botão "Pular", os pontos de progresso e os botões "Voltar" e "Próximo" (que vira
"Começar" no último passo):

```tsx title="src/app/onboarding.tsx"
import { router } from 'expo-router';

import { useUserPreferences } from 'tempest-react-native-sdk';
import { OnboardingScreen, type OnboardingStep } from 'tempest-react-native-sdk/screens';

const steps: OnboardingStep[] = [
  { id: 'welcome', badge: 'Novo', title: 'Bem-vindo ao Acme', description: 'Organize suas tarefas em um só lugar.' },
  { id: 'sync', title: 'Sincronize tudo', description: 'Seus dados ficam salvos no aparelho e na nuvem.' },
  { id: 'start', title: 'Pronto para começar', description: 'Crie sua primeira tarefa em segundos.' },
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
      nextLabel="Avançar"
      finishLabel="Vamos lá"
    />
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `steps` | `OnboardingStep[]` | — | Os passos. Lista vazia não renderiza nada. |
| `onComplete` | `() => void` | — | Chamado pelo botão do último passo. |
| `onSkip` | `() => void` | — | Mostra "Pular" (fora do último passo) e é chamado ao tocar. |
| `nextLabel` | `string` | `'Próximo'` | Botão de avançar. |
| `backLabel` | `string` | `'Voltar'` | Botão de voltar (oculto no primeiro passo). |
| `skipLabel` | `string` | `'Pular'` | Botão de pular. |
| `finishLabel` | `string` | `'Começar'` | Botão do último passo. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma dos botões e do `StepIndicator` (`tempest.onboarding.*`). Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |

`OnboardingStep`:

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `id` | `string` | Chave única do passo. |
| `badge` | `string` | Selo acima do título (opcional). |
| `title` | `string` | Título. |
| `description` | `string` | Texto abaixo do título. |
| `illustration` | `ReactNode` | Ilustração acima do texto (opcional). |

!!! warning "`completeOnboarding` pode falhar"
    `completeOnboarding` (de `useUserPreferences`) rejeita quando o armazenamento falha.
    A flag continua `true` na sessão, então navegue no `finally`, como no exemplo, para
    o usuário nunca ficar preso na apresentação. Veja
    [Preferências](../tutorial/preferences.md).

Com um passo só, o contador e os pontos somem e o deslize fica desligado.

### `OnboardingSlide` e `StepIndicator`

As peças da tela, para montar uma apresentação própria. `StepIndicator` mostra um ponto
por passo; com `onSelectStep`, cada ponto vira um botão que pula para o passo:

```tsx
import { useState } from 'react';
import { View } from 'react-native';

import { OnboardingSlide, StepIndicator, type OnboardingStep } from 'tempest-react-native-sdk/screens';

const steps: OnboardingStep[] = [
  { id: 'a', title: 'Passo um', description: 'Comece por aqui.' },
  { id: 'b', title: 'Passo dois', description: 'Depois, isto.' },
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

| `OnboardingSlide` | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `step` | `OnboardingStep` | — | O passo a desenhar. |
| `width` | `number` | — | Largura fixa do slide (usada pelo pager). |
| `isActive` | `boolean` | `false` | Vira `accessibilityState.selected`. |

| `StepIndicator` | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `total` | `number` | — | Número de passos. `0` ou menos não renderiza nada. |
| `currentIndex` | `number` | — | Passo atual (limitado ao intervalo válido). |
| `onSelectStep` | `(index: number) => void` | — | Torna os pontos tocáveis. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma dos rótulos de acessibilidade. Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. |

!!! info "Acessibilidade"
    O `StepIndicator` é um `progressbar` com valor `now`/`max`. O rótulo ("Passo 1 de 3",
    "Ir para o passo 2") vem de `tempest.onboarding.progress` e `.goTo`.

## `HomeShellScreen`: o início

Saudação com avatar e nome do perfil salvo, um selo com o nome do app, uma grade de
**ações rápidas** e o seu conteúdo embaixo:

```tsx title="src/app/(tabs)/index.tsx"
import { router } from 'expo-router';

import { HomeShellScreen, QuickActionCard, type HomeQuickAction } from 'tempest-react-native-sdk/screens';

const quickActions: HomeQuickAction[] = [
  { id: 'new', title: 'Nova tarefa', subtitle: 'Anote algo rápido', onPress: () => router.push('/') },
  { id: 'inbox', title: 'Caixa de entrada', subtitle: '3 pendentes', badge: '3' },
];

export default function HomeScreen() {
  return (
    <HomeShellScreen appName="Acme" subtitle="O que vamos fazer hoje?" quickActions={quickActions}>
      <QuickActionCard
        title="Relatórios"
        subtitle="Veja o resumo da semana"
        badge="Novo"
        onPress={() => router.push('/')}
      />
    </HomeShellScreen>
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `appName` | `string` | `'Tempest SDK'` | Texto do selo acima da saudação. |
| `subtitle` | `string` | "Explore recursos, componentes e preferências do aplicativo." | Linha abaixo da saudação. String vazia esconde. |
| `greetingLabel` | `string` | "Olá, {name}" | Saudação; `{name}` vira o nome do perfil. |
| `quickActionsLabel` | `string` | "Ações rápidas" | Título da seção de ações. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma do subtítulo, da saudação e do título (`tempest.homeShell.*`). Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `quickActions` | `HomeQuickAction[]` | — | Cartões da seção "Ações rápidas". |
| `headerRight` | `ReactNode` | — | Conteúdo à direita da saudação (ex.: um botão de notificações). |
| `children` | `ReactNode` | — | Conteúdo abaixo das ações. |

!!! warning "Passe `appName` e `subtitle`"
    Os padrões falam do próprio SDK ("Tempest SDK", "Explore recursos, componentes...").
    `appName` não muda com o idioma: é a marca de demonstração. A saudação e o título
    "Ações rápidas" seguem o idioma (`tempest.homeShell.*`).

!!! info "Precisa do provider de preferências"
    `HomeShellScreen`, `SettingsShellScreen` e `EditProfileModal` leem o perfil de
    `useUserPreferences`. O `AppProviders` (ou o `TempestProvider`) já monta o
    `UserPreferencesProvider`; fora dele, a tela lança
    `useUserPreferences must be used within a UserPreferencesProvider`.

### `QuickActionCard`

Um cartão de ação: ícone e selo no topo, título e subtítulo (duas linhas cada). Com
`onPress` vira um botão acessível com o título como nome; sem, é um cartão estático.

`HomeQuickAction` (e as props do `QuickActionCard`, que trocam `id` por `style` e
`testID`):

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `id` | `string` | Chave do cartão na grade (só em `HomeQuickAction`). |
| `title` | `string` | Título. |
| `subtitle` | `string` | Texto de apoio. |
| `badge` | `string` | Selo no canto. |
| `icon` | `ReactNode` | Ícone no canto. |
| `onPress` | `() => void` | Ação ao tocar. |

## `SettingsShellScreen`: os ajustes

Uma tela de ajustes completa: cartão do perfil (que abre o `EditProfileModal`), seletor
de tema salvo no aparelho (Claro, Escuro, Sistema), as suas seções, "Rever apresentação"
e a versão do app:

```tsx title="src/app/(tabs)/settings.tsx"
import { router } from 'expo-router';

import { SettingsShellScreen } from 'tempest-react-native-sdk/screens';
import { ListSection, ListTile } from 'tempest-react-native-sdk/ui';

export default function SettingsRoute() {
  return (
    <SettingsShellScreen
      title="Ajustes"
      appVersion="2.4.0"
      onReplayOnboarding={() => router.replace('/onboarding')}
      extraSections={
        <ListSection title="Conta">
          <ListTile title="Plano" value="Pro" />
        </ListSection>
      }
      footerNote="Acme · feito com carinho"
    />
  );
}
```

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `title` | `string` | `'Configurações'` | Título da tela. |
| `subtitle` | `string` | "Gerencie seu perfil, aparência e preferências do aplicativo." | Texto abaixo do título. |
| `appVersion` | `string` | `'1.0.0'` | Versão na seção "Aplicativo" (recebe `v` na frente quando não tem). |
| `extraSections` | `ReactNode` | — | Suas seções, entre "Aparência" e "Aplicativo". |
| `onReplayOnboarding` | `() => void` | — | Chamado depois que a flag de apresentação foi zerada com sucesso. Navegue para a apresentação aqui. |
| `footerNote` | `string` | — | Legenda no fim da tela. |
| `labels` | `Partial<SettingsShellLabels>` | — | Títulos de seção e linha, opções de tema e mensagens de erro (`appearance`, `theme`, `themeLight`, `themeDark`, `themeSystem`, `app`, `replay`, `replayHint`, `version`, `themeError`, `replayError`). |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma dos textos padrão (`tempest.settingsShell.*`); repassado ao `UserProfileCard` e ao `EditProfileModal`. Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |

!!! tip "Falhas de armazenamento"
    Trocar o tema e zerar a apresentação gravam no aparelho. Se a gravação falhar, o
    provider desfaz a mudança e a tela mostra um `ErrorText` sob a seção que falhou;
    `onReplayOnboarding` só roda quando a gravação deu certo.

!!! tip "A versão real do app"
    `appVersion` não lê nada sozinho. Use `Constants.expoConfig?.version` do
    `expo-constants` (ou `nativeApplicationVersion` do `expo-application`).

Os títulos das seções e das linhas ("Aparência", "Tema do aplicativo", "Rever
apresentação", "Versão") seguem o idioma (`tempest.settingsShell.*`); troque-os em
`labels`.

### `SettingsScreen`

`SettingsScreen` (sem props) é o `SettingsShellScreen` já configurado como no app de
demonstração do SDK: versão de `expo-constants`, seção "SDK" com o nome do pacote e o tema
ativo, e "Rever apresentação" levando para `/onboarding`. Em um app seu, prefira o
`SettingsShellScreen` com as suas seções.

### `UserProfileCard` e `EditProfileModal`

As duas peças de perfil da tela de ajustes, para usar em outra tela:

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
      <UserProfileCard profile={userProfile} actionLabel="Alterar" onPress={() => setEditing(true)} />
      <EditProfileModal visible={editing} onClose={() => setEditing(false)} />
    </View>
  );
}
```

| `UserProfileCard` | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `profile` | `UserProfile` | — | `{ displayName, email?, avatarUri? }`. Sem e-mail, mostra "Toque para configurar seu perfil". |
| `onPress` | `() => void` | — | Torna o cartão um botão e mostra o selo de ação. |
| `actionLabel` | `string` | `'Editar'` | Texto do selo. |
| `hintLabel` | `string` | "Toque para configurar seu perfil" | Linha mostrada sem e-mail. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma dos textos padrão (`tempest.userProfileCard.*`). Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do cartão. |
| `testID` | `string` | — | ID de teste. |

| `EditProfileModal` | Tipo | Descrição |
| --- | --- | --- |
| `visible` | `boolean` | Abre a folha. |
| `onClose` | `() => void` | Chamado ao cancelar, ao tocar fora e depois de salvar com sucesso. |
| `labels` | `Partial<EditProfileLabels>` | Título, subtítulo, botões, rótulos e placeholders dos campos e as mensagens `nameRequired`/`saveError` (`tempest.editProfile.*`). |
| `locale` | `TempestLocale` | Idioma dos textos padrão; sem ela, o do `I18nProvider`, senão pt-BR. |

O `EditProfileModal` é uma folha inferior com Nome (obrigatório) e E-mail. Ao abrir, o
formulário recarrega o perfil salvo. "Salvar" apara os textos, grava com `updateProfile`
(e-mail vazio vira `undefined`) e fecha.

!!! info "Falha ao salvar o perfil"
    Se `updateProfile` rejeitar (armazenamento cheio, permissão revogada), a folha fica
    aberta com o rascunho intacto e um `ErrorText` avisa "Não foi possível salvar o
    perfil.". A mensagem some na próxima tentativa de salvar ou quando a folha reabre.

## Recapitulando

- `AuthPage` é a casca: `split` (topo colorido + folha no celular, metade/metade a partir
  de `breakpoint`) ou `card`. `aside.background` é só cor.
- `AuthForm` gera o formulário de `fields` + `schema` (qualquer `safeParse`); os presets
  `LoginForm`, `SignUpForm`, `ForgotPasswordForm` e `ResetPasswordForm` já trazem tudo.
- Lance um `TempestApiError` com `fields` no `onSubmit` para marcar os campos; o resto vai
  para o alerta. O formulário não relança: use `onError`.
- Os textos seguem o `I18nProvider` (chaves `tempest.auth.*`); `locale="en"` fixa o inglês; `createAuthSchemas` cria schemas em
  qualquer idioma.
- Links e `back` aceitam só rota `/...` e `http(s)`.
- `OnboardingScreen`, `HomeShellScreen` e `SettingsShellScreen` (de `/screens`) são telas
  completas ligadas ao `useUserPreferences`; os textos fixos delas estão em pt-BR.
- Telas de estado e `ProfilePage`: [Páginas prontas](../tutorial/pages.md).
