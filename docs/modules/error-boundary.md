# Error Boundary

`ErrorBoundary` captura o erro lançado durante o render de qualquer descendente e mostra
um fallback no lugar da tela quebrada. `useErrorHandler` estende isso para erros
assíncronos, que o React não captura sozinho. A API é a mesma do `tempest-react-sdk`.

```tsx
import { ErrorBoundary, useErrorHandler } from 'tempest-react-native-sdk/error-boundary';
```

Nenhuma dependência opcional: error boundary é recurso do React, não do DOM, então
funciona igual no Android, no iOS e no web.

!!! info "Por que isso importa no celular"
    Sem boundary, um erro de render em release desmonta a árvore inteira e o app fecha ou
    fica em branco. Com um boundary, só o ramo quebrado vira um fallback com botão de
    tentar de novo, e o resto continua de pé.

## Uso típico

`fallback` aceita um nó fixo ou uma render-prop que recebe `{ error, reset }`. A
render-prop é o caminho recomendado:

```tsx title="src/app/_layout.tsx"
import { Slot, usePathname } from 'expo-router';

import { ErrorBoundary } from 'tempest-react-native-sdk/error-boundary';
import { createLogger } from 'tempest-react-native-sdk/logger';
import { ErrorState } from 'tempest-react-native-sdk/ui';

const log = createLogger();

export default function RootLayout() {
  const pathname = usePathname();

  return (
    <ErrorBoundary
      resetKeys={[pathname]}
      onError={(error, info) => log.error(error.message, { stack: info.componentStack })}
      fallback={({ error, reset }) => (
        <ErrorState description={error.message} onRetry={reset} />
      )}>
      <Slot />
    </ErrorBoundary>
  );
}
```

### Props

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `children` | `ReactNode` | obrigatório | A árvore protegida |
| `fallback` | `ReactNode \| ((props: ErrorBoundaryRenderProps) => ReactNode)` | obrigatório | O que aparece no lugar da árvore quando ela lança |
| `onError` | `(error: Error, info: ErrorInfo) => void` | nenhum | Chamado no `componentDidCatch`; encaminhe para logger ou telemetria |
| `resetKeys` | `readonly unknown[]` | nenhum | Quando qualquer valor muda (por `Object.is`) ou o tamanho muda, o boundary reseta sozinho |

`ErrorBoundaryRenderProps` tem `error: Error` (o que foi lançado) e `reset: () => void`
(limpa o estado e renderiza os filhos de novo).

!!! tip "`resetKeys` limpa o erro ao navegar"
    Com `resetKeys={[pathname]}` (o `usePathname()` do Expo Router), o boundary se recupera
    sozinho quando a pessoa troca de rota. Sem isso, o fallback fica na tela até um
    `reset()` manual.

!!! warning "Em desenvolvimento a tela vermelha aparece antes"
    No modo dev o React Native ainda mostra a LogBox (a tela vermelha) para um erro que o
    boundary capturou; feche-a para ver o fallback. Em build de release só o fallback
    aparece.

!!! tip "Página de erro pronta"
    `ErrorPage`, de `tempest-react-native-sdk/screens`, é uma tela cheia que aceita
    `error` e `reset`. Como a render-prop é **chamada** e não montada como componente,
    use a forma `fallback={(props) => <ErrorPage {...props} />}`: assim os hooks da
    `ErrorPage` rodam dentro de um componente de verdade.

```tsx
import type { ReactNode } from 'react';

import { ErrorBoundary } from 'tempest-react-native-sdk/error-boundary';
import { ErrorPage } from 'tempest-react-native-sdk/screens';

export function CrashShield({ children }: { children: ReactNode }) {
  return <ErrorBoundary fallback={(props) => <ErrorPage {...props} />}>{children}</ErrorBoundary>;
}
```

## Erros assíncronos com `useErrorHandler`

Boundaries só capturam erros lançados **durante o render**, num lifecycle ou num
construtor. Falha em `onPress`, timer, WebSocket ou `Promise` acontece fora do render e o
React não a vê. `useErrorHandler()` devolve uma função estável que re-lança o erro dentro
de um `setState`, forçando um render que o boundary mais próximo intercepta.

```tsx
import { useEffect, useState } from 'react';

import { useErrorHandler } from 'tempest-react-native-sdk/error-boundary';
import { ThemedText } from 'tempest-react-native-sdk/ui';

async function loadBalance(): Promise<number> {
  const response = await fetch('https://example.com/api/balance');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as number;
}

export function Balance() {
  const throwError = useErrorHandler();
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    loadBalance().then(setBalance).catch(throwError);
  }, [throwError]);

  return <ThemedText>{balance === null ? '…' : `R$ ${balance}`}</ThemedText>;
}
```

- Um valor que não é `Error` (string, objeto) é embrulhado em `new Error(String(valor))`.
- **Abort não derruba a tela:** um erro com `name` `AbortError`,
  `SessionSupersededError` ou `ResumableUploadSupersededError`, ou com
  `isCancelledError: true`, é descartado em silêncio. Uma requisição que a pessoa cancelou,
  ou que pertencia a uma sessão que já acabou, não é crash. A regra é a do
  `isAbortLikeError` de [HTTP](http.md).

## Pelo `AppProviders`

`AppProviders` (raiz do pacote) monta o `ErrorBoundary` como a camada **mais externa**,
acima de query, tema e i18n. É opt-in: só monta quando você passa `errorBoundary`.

```tsx
import type { ReactNode } from 'react';

import { AppProviders } from 'tempest-react-native-sdk';
import { ErrorState } from 'tempest-react-native-sdk/ui';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AppProviders
      errorBoundary={{
        fallback: ({ error, reset }) => <ErrorState description={error.message} onRetry={reset} />,
      }}>
      {children}
    </AppProviders>
  );
}
```

## Onde colocar boundaries

- **Um global** no layout raiz (pelo `AppProviders` ou à mão): a rede de segurança.
- **Locais** em volta de widgets opcionais (gráfico, mapa, feed lateral), para que uma
  falha isolada não leve a tela inteira. Cada um tem o próprio `fallback` e `resetKeys`.

## Recapitulando

- `ErrorBoundary` captura erros de render; `fallback` é nó fixo ou `({ error, reset })`.
- `onError(error, info)` leva o erro para o [logger](logger.md) ou a [telemetria](telemetry.md).
- `resetKeys={[pathname]}` reseta o boundary ao trocar de rota.
- `useErrorHandler()` leva erros assíncronos ao boundary e ignora abort.
- `AppProviders` monta o boundary global quando recebe `errorBoundary`.
- Em dev a LogBox aparece antes do fallback; em release, só o fallback.
