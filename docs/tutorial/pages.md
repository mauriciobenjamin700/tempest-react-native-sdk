# Páginas prontas

O subpath `tempest-react-native-sdk/screens` reúne telas completas que seguem o tema e a
área segura do app. Você só liga as ações e os dados do seu domínio. 🧩

| Página | Quando usar | Peers opcionais |
| --- | --- | --- |
| `StatusPage` | Casca compartilhada para telas de estado próprias (ex.: offline, conta suspensa) | — |
| `NotFoundPage` | Rota inexistente (`src/app/+not-found.tsx`) | — |
| `ErrorPage` | Fallback de `ErrorBoundary` ou erro HTTP (`500`/`503`) | `expo-clipboard` (já obrigatório na raiz) |
| `PermissionPage` / `usePermissionStatus` | Câmera, microfone, localização, notificações e fotos (`mediaLibrary`) | `expo-camera`, `expo-audio`, `expo-location`, `expo-notifications`, `expo-image-picker` (só o da permissão usada) |
| `PermissionPrompt` / `usePermissionPrompt` | Pré-pedido estilizado antes do diálogo do sistema; veja [Pedir permissão com contexto](permission-prompt.md) | as mesmas do `PermissionPage` |
| `ForceUpdatePage` | Binário antigo ou atualização OTA | `expo-application`, `expo-updates` |
| `MaintenancePage` | Serviço em manutenção com previsão de volta | — |
| `ProfilePage` | Perfil do usuário com avatar, seções e sair | — |

## 1. Rota inexistente (`NotFoundPage`)

```tsx title="src/app/+not-found.tsx"
import { NotFoundPage } from 'tempest-react-native-sdk/screens';

export default function NotFoundRoute() {
  return <NotFoundPage showPath homeHref="/" />;
}
```

- `homeHref` usa `router.replace` para voltar ao início.
- O botão "Voltar" só aparece quando `router.canGoBack()` é `true` (ou quando você passa
  `onGoBack`).
- `showPath` exibe o caminho pedido para facilitar o suporte.

## 2. Tela de erro (`ErrorPage`)

```tsx title="src/app/_layout.tsx"
import { ErrorBoundary } from 'tempest-react-native-sdk/error-boundary';
import { ErrorPage } from 'tempest-react-native-sdk/screens';

<ErrorBoundary fallback={(props) => <ErrorPage {...props} showDetails={__DEV__} />}>
  <Stack />
</ErrorBoundary>
```

!!! warning "Detalhes técnicos desligados por padrão"
    `showDetails` começa como `false` para não vazar mensagem ou stack trace em
    produção. Em desenvolvimento você pode ligar para inspecionar e copiar o erro.

Erros `TempestApiError` de `/http` (como `503`) já escolhem título e descrição adequados;
você também pode passar `status={503}` diretamente.

## 3. Permissões do sistema (`PermissionPage`)

```tsx title="src/app/scanner.tsx"
import { PermissionPage } from 'tempest-react-native-sdk/screens';

export default function ScannerScreen() {
  return (
    <PermissionPage permission="camera">
      <BarcodeScanner />
    </PermissionPage>
  );
}
```

Quando a permissão é negada de forma permanente (`canAskAgain: false`), o botão muda para
"Abrir ajustes" (`Linking.openSettings()`). Ao voltar para o app (`AppState` `active`), o
hook `usePermissionStatus` revalida automaticamente.

!!! tip "Pedir num modal, sem trocar a tela"
    Para pedir a permissão no meio de um fluxo (um botão "Escanear", ativar avisos), use o
    pré-pedido: [Pedir permissão com contexto](permission-prompt.md).

## 4. Atualização obrigatória e manutenção

```tsx
import {
  ForceUpdatePage,
  MaintenancePage,
  compareVersions,
} from 'tempest-react-native-sdk/screens';

if (compareVersions(currentVersion, minVersion) < 0) {
  return (
    <ForceUpdatePage
      minimumVersion={minVersion}
      preferOta
      storeUrl={{
        ios: 'https://apps.apple.com/app/id000000000',
        android: 'https://play.google.com/store/apps/details?id=com.exemplo.app',
      }}
    />
  );
}
```

- Enquanto `dismissible` for `false` (padrão), o botão voltar do Android é bloqueado.
- `MaintenancePage` aceita `until` (`Date` ou string ISO), `onRetry` e `statusUrl`.

## 5. Perfil (`ProfilePage`)

```tsx
import { ProfilePage } from 'tempest-react-native-sdk/screens';

<ProfilePage
  user={{ name: 'Maria Silva', email: 'maria@exemplo.com', subtitle: 'Plano Pro' }}
  sections={[
    {
      title: 'Conta',
      items: [{ id: 'plan', label: 'Plano', value: 'Pro', onPress: openBilling }],
    },
  ]}
  onEdit={openEditProfile}
  onSignOut={logout}
/>
```

Sem `avatarUrl`, o `Avatar` renderiza as iniciais do usuário. O botão "Sair" abre um
`ConfirmDialog` por padrão (`confirmSignOut={false}` desliga a confirmação).

## 6. Telas de estado próprias (`StatusPage`)

`NotFoundPage`, `ErrorPage`, `ForceUpdatePage` e `MaintenancePage` compartilham a mesma
casca `StatusPage`. Use-a diretamente para telas do seu domínio (ex.: "Sem conexão",
"Conta suspensa") mantendo o mesmo ritmo visual:

```tsx
import { StatusPage } from 'tempest-react-native-sdk/screens';
import { Button, Icon, ThemedText } from 'tempest-react-native-sdk/ui';

<StatusPage
  tone="warning"
  alert
  icon={<Icon name="triangle-exclamation-point" size={32} />}
  title="Sem conexão"
  description="Verifique sua internet e tente novamente."
  meta={<ThemedText type="caption">offline</ThemedText>}
  actions={<Button label="Tentar de novo" onPress={retry} />}
/>
```

!!! note "Acessibilidade"
    O título usa `accessibilityRole="header"`. Com `alert={true}`, a coluna de conteúdo
    recebe `accessibilityRole="alert"` e `accessibilityLiveRegion="assertive"` para ser
    anunciada imediatamente por leitores de tela.

## 7. Em outro idioma

`NotFoundPage`, `ErrorPage`, `PermissionPage`, `MaintenancePage` e `ProfilePage` leem o
catálogo do `I18nProvider` (veja [i18n](../modules/i18n.md)): os textos padrão seguem o
idioma dele, e as chaves `tempest.notFound.*`, `tempest.errorPage.*`,
`tempest.permission.*`, `tempest.maintenance.*` e `tempest.profilePage.*` trocam cada
frase. Cada página recebe ainda `locale` (qualquer tag; inglês para `en`/`en-*`, pt-BR
para o resto), que fixa o idioma sem olhar o catálogo. Os props de texto (`title`,
`description`, `retryLabel`...) vencem tudo.

```tsx
<NotFoundPage locale="en" showPath homeHref="/" />
```

- `MaintenancePage` formata `until` no idioma resolvido.
- `ProfilePage` repassa `locale` ao `ConfirmDialog` de "Sair".
- `ForceUpdatePage` ainda tem texto fixo em pt-BR.

## Recap

- Todas as páginas ficam em `tempest-react-native-sdk/screens`.
- Os textos seguem o `I18nProvider`; `locale` fixa o idioma de uma página.
- Os módulos nativos de permissão, versão e OTA são peers opcionais carregados sob demanda.
- Use `compareVersions(atual, minima)` para decidir quando exibir `ForceUpdatePage`.
