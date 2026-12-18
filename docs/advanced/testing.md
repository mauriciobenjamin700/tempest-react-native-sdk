# Testes com Jest

Componentes que usam `useTheme`, `useStyles` ou `useUserPreferences` precisam dos providers
do SDK para renderizar. Em teste, você não quer AsyncStorage de verdade nem câmera de
verdade. O subpath `tempest-react-native-sdk/testing` resolve isso, e o pacote traz um
preset do Jest pronto. 🧪

## Instale

```bash
npx expo install jest jest-expo @types/jest @testing-library/react-native -- --save-dev
```

`@testing-library/react-native` é a peer opcional do `/testing`, e `jest-expo` é a base do
preset do SDK.

## Configure o preset

Crie `jest.config.js` na raiz do app:

```js title="jest.config.js"
module.exports = {
  preset: 'tempest-react-native-sdk',
};
```

E o script no `package.json`:

```json title="package.json (trecho)"
{
  "scripts": {
    "test": "jest"
  }
}
```

O preset é o `jest-expo` com o que o SDK precisa a mais: os ícones do
`@solar-icons/react-native` só são publicados como ES modules, então o preset mapeia cada
ícone para o arquivo `.mjs` e o transforma com o mesmo Babel do `jest-expo`.

!!! note "Sem `transformIgnorePatterns` para o SDK"
    O pacote publica CommonJS na condição `require` do `exports`, que é a que o Jest usa.
    Você não precisa liberar `tempest-react-native-sdk` no `transformIgnorePatterns`.

## Um componente para testar

```tsx title="src/components/Greeting.tsx"
import { Text } from 'react-native';

import { useTheme, useUserPreferences } from 'tempest-react-native-sdk';

export function Greeting() {
  const theme = useTheme();
  const { userProfile } = useUserPreferences();

  return <Text style={{ color: theme.colors.text }}>{`Olá, ${userProfile.displayName}!`}</Text>;
}
```

## O teste

```tsx title="src/components/__tests__/Greeting.test.tsx"
import { screen } from '@testing-library/react-native';

import { createMemoryStorage, STORAGE_KEYS } from 'tempest-react-native-sdk';
import { renderWithTempestProviders } from 'tempest-react-native-sdk/testing';

import { Greeting } from '../Greeting';

test('mostra o perfil padrão', async () => {
  renderWithTempestProviders(<Greeting />, {
    providers: { defaultProfile: { displayName: 'Ana' } },
  });

  expect(await screen.findByText('Olá, Ana!')).toBeTruthy();
});

test('lê o perfil salvo no storage', async () => {
  const storage = createMemoryStorage({
    [STORAGE_KEYS.userProfile]: JSON.stringify({ displayName: 'Bia' }),
  });

  renderWithTempestProviders(<Greeting />, { providers: { storage } });

  expect(await screen.findByText('Olá, Bia!')).toBeTruthy();
});
```

Por partes:

`renderWithTempestProviders(ui, options)`
:   O `render` da Testing Library, já dentro de um `TempestProvider` de teste: storage em
    memória (`createMemoryStorage()`), adapter de câmera mock e métricas de safe area
    fixas (`TEST_SAFE_AREA_METRICS`, uma tela de 390 × 844 sem insets).

`providers`
:   Qualquer prop do `TempestProvider`: `storage`, `defaultProfile`,
    `initialThemePreference`, `themeOverrides`, `camera`.

`createMemoryStorage(entradas)`
:   Começa o teste com dados "salvos". `STORAGE_KEYS` tem as chaves que o SDK usa.

`findByText`
:   As preferências são lidas de forma assíncrona; `findBy*` espera a hidratação.

## Query client e toasts nos testes

O wrapper de teste monta só o `TempestProvider`. Se a tela usa `useQuery` ou `useToast`,
acrescente esses providers pela opção `wrapper`. Um helper do app deixa isso em um lugar:

```tsx title="src/test-utils.tsx"
import type { ReactElement, ReactNode } from 'react';

import { QueryProvider } from 'tempest-react-native-sdk/query';
import { renderWithTempestProviders } from 'tempest-react-native-sdk/testing';
import { ToastProvider } from 'tempest-react-native-sdk/ui';

function AppTestProviders({ children }: { children: ReactNode }) {
  return (
    <QueryProvider defaultOptions={{ queries: { retry: false } }}>
      <ToastProvider>{children}</ToastProvider>
    </QueryProvider>
  );
}

export function renderApp(ui: ReactElement) {
  return renderWithTempestProviders(ui, { wrapper: AppTestProviders });
}
```

O `wrapper` fica **dentro** do `TempestProvider`, então os toasts e as telas continuam com
o tema.

??? info "Mock de API com `createMockHandlers`"
    `createMockHandlers([{ method: 'GET', path: '/todos', status: 200, body: [...] }])`
    normaliza fixtures de resposta (status e headers padrão) para você registrar num
    servidor de mock como o MSW. O SDK não depende do MSW.

## Recap

- `jest.config.js` com `preset: 'tempest-react-native-sdk'`.
- `renderWithTempestProviders` renderiza com storage em memória, câmera mock e safe area
  fixa; `providers` ajusta o `TempestProvider`.
- Use `wrapper` para acrescentar `QueryProvider` e `ToastProvider` quando a tela precisar.
