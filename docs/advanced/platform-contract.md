# Contrato de plataforma

O SDK promete uma coisa simples: **o que está fora de `/ios` e `/android` funciona igual em
Android, iOS e web**. Esta página explica onde cada API mora e as regras que mantêm essa
promessa. 🤝

## Três lugares

| Import | Quando |
| --- | --- |
| `tempest-react-native-sdk` e os subpaths de domínio (`/ui`, `/hooks`, `/http`, ...) | Funciona em Android, iOS e web com a mesma API. Diferenças visuais ficam internas (arquivos `index.ios.tsx` / `index.android.tsx` dentro do pacote). |
| `tempest-react-native-sdk/ios` | Só existe, ou só existe com fidelidade, no iOS: controles SwiftUI via `@expo/ui`, sheet nativo com detents, Liquid Glass, SF Symbols, haptics do iOS. |
| `tempest-react-native-sdk/android` | Só existe, ou só existe com fidelidade, no Android: controles Jetpack Compose, Material You, botão voltar, toast nativo. |

## Na plataforma errada

Um componente ou função de plataforma usado na plataforma errada **lança um `Error` claro
em desenvolvimento** (`__DEV__`) e **renderiza `null` (ou não faz nada) em produção**. Em
dev você descobre o erro na hora; em produção o app não cai. Três exceções, feitas para
código compartilhado, não fazem nada fora da plataforma também em dev: `triggerHaptic`
(`/ios`), `useMaterialYouThemeOverrides` (`/android`, devolve `undefined`) e
`useMaterialYouColors` (`/android`, devolve `{ colors: null, isDynamic: false }`).

Guarde a chamada com `Platform.OS`:

```tsx title="src/components/DueDateField.tsx"
import { useState } from 'react';
import { Platform } from 'react-native';

import { DatePicker } from 'tempest-react-native-sdk/ios';
import { Input } from 'tempest-react-native-sdk/ui';

export function DueDateField() {
  const [date, setDate] = useState('');

  return Platform.OS === 'ios' ? (
    <DatePicker label="Prazo" value={date} onChange={setDate} />
  ) : (
    <Input label="Prazo (AAAA-MM-DD)" value={date} onChangeText={setDate} />
  );
}
```

Ou com arquivos por plataforma (`DueDateField.ios.tsx` + `DueDateField.tsx`), que é a forma
certa para **hooks**, já que eles não podem ser chamados condicionalmente. O tutorial
mostra os dois jeitos em [APIs de plataforma](../tutorial/platform-apis.md).

!!! tip "Importar não é renderizar"
    Importar `/ios` num arquivo que também roda no Android é permitido: o erro só acontece
    quando a API é **usada** na plataforma errada. Só lembre que as peers de `/ios` precisam
    estar instaladas, porque o Metro empacota o mesmo código para todas as plataformas.

## As regras internas

Dentro do repositório, `npm run check:platform` garante o contrato:

- Só os arquivos de `src/ios/` e o entry `src/sdk/ios.ts` importam `src/ios`; o mesmo vale
  para `src/android/` e `src/sdk/android.ts`.
- Nenhum outro entry (a raiz, `/ui`, `/hooks`, ...) importa um entry de plataforma. Por
  isso importar a raiz nunca puxa SwiftUI ou Jetpack Compose para o seu bundle.

## Recap

- Fora de `/ios` e `/android`: mesma API em todas as plataformas.
- Em `/ios` e `/android`: erro em dev, `null` em produção na plataforma errada.
- Guarde com `Platform.OS` ou com arquivos `.ios.tsx`/`.android.tsx`.
