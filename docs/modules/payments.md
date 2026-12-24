# Pagamentos (`/payments`)

A tela do Pix e o texto do resultado de um cartão, falando o mesmo contrato que um backend
feito com o `tempest-fastapi-sdk` devolve. O app **nunca** decide que algo foi pago: ele
mostra o que o backend reporta. 💸

```tsx
import { PixCheckout, describeCardCharge } from 'tempest-react-native-sdk/payments';
```

O `/payments` não tem peer opcional. O `PixCheckout` usa `expo-clipboard` e `expo-image`,
que já são peers obrigatórias do SDK (instaladas na [instalação](../installation.md)).
Funciona no Expo Go.

## O contrato que vem do backend

Os tipos espelham os schemas Pydantic do backend, serializados com
`model_dump(mode='json')`: campos em `snake_case`, datas em ISO 8601 e **dinheiro em
centavos inteiros**, nunca `float`.

| Tipo | O que é |
| --- | --- |
| `PaymentStatus` | `'pending' \| 'authorized' \| 'paid' \| 'expired' \| 'cancelled' \| 'refunded' \| 'charged_back' \| 'in_analysis' \| 'failed' \| 'unknown'`. |
| `PixCharge` | Cobrança Pix: `provider`, `provider_charge_id`, `reference`, `amount_cents`, `currency`, `status`, `provider_status`, `br_code`, `qr_code_base64`, `qr_code_image_url`, `end_to_end_id`, `expires_at`, `paid_at`, `raw?`. |
| `CardChargeRequest` | Corpo para cobrar um cartão tokenizado: `amount_cents`, `reference`, `card_token`, `payment_method_id`, `installments?`, `capture?`, `description?`, `payer?`. |
| `CardCharge` | Cobrança de cartão: `status`, `status_detail`, `refunded_cents`, `installments`, `installment_amount_cents`, `payer_total_cents`... |
| `PaymentPayer` | `name`, `tax_id`, `email`, `phone` (todos opcionais). |

!!! warning "`unknown` é um estado real"
    O backend usa `unknown` para um estado do provedor que ele ainda não classifica. Mostre
    como "estamos verificando", nunca como pago ou recusado.

## A tela do Pix: `PixCheckout`

Valor, QR, copia-e-cola com botão de copiar, contagem regressiva e o estado atual. Junte com
o `usePixCharge` (de `tempest-react-native-sdk/hooks`) para acompanhar a cobrança até um
estado final:

```tsx
import { View } from 'react-native';

import { usePixCharge } from 'tempest-react-native-sdk/hooks';
import { PixCheckout, type PixCharge } from 'tempest-react-native-sdk/payments';
import { Button } from 'tempest-react-native-sdk/ui';

async function readCharge(id: string, signal: AbortSignal): Promise<PixCharge> {
  const response = await fetch(`https://api.example.com/api/pix/${id}`, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as PixCharge;
}

export function PixPaymentScreen({ created, onRetry }: { created: PixCharge; onRetry: () => void }) {
  const { charge, error } = usePixCharge(created, {
    refresh: (signal) => readCharge(created.provider_charge_id, signal),
    intervalMs: 4000,
  });

  return (
    <View style={{ padding: 16 }}>
      <PixCheckout
        charge={charge}
        qrSize={240}
        footer={
          charge.status === 'expired' || charge.status === 'failed' ? (
            <Button label="Gerar novo Pix" onPress={onRetry} />
          ) : error ? (
            'Sem conexão; tentando de novo...'
          ) : undefined
        }
      />
    </View>
  );
}
```

O `usePixCharge` consulta em sequência a cada `intervalMs` (padrão `5000`), para no estado
final, mantém a última cobrança boa quando uma leitura falha (e expõe o erro em `error`)
e nunca deixa um estado final voltar atrás. Para push em vez de polling, passe
`subscribe: (emit) => cleanup` (SSE ou WebSocket, veja [/sse](sse.md) e
[/ws](websocket.md)).

### Props

| Prop | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `charge` | `PixCharge` | — | A cobrança como o backend reporta. Obrigatória. |
| `qrSize` | `number` | `220` | Lado do QR em dp. |
| `labels` | `Partial<PixCheckoutLabels>` (com `states` parcial) | chaves `tempest.pix.*` | Textos mesclados sobre o padrão. |
| `locale` | `TempestLocale` | idioma do `I18nProvider`, senão `'pt-BR'` | Idioma dos textos e do valor (`Money`). Inglês para `en`/`en-*`, pt-BR para o resto; ignora as chaves do catálogo. |
| `formatRemaining` | `(ms: number) => string` | `formatPixRemaining` | Formato da contagem. |
| `onCopied` | `() => void` | — | Chamado depois que o copia-e-cola chegou na área de transferência. |
| `footer` | `ReactNode` | — | Abaixo do estado, ex.: botão "gerar novo Pix". Texto puro é envolvido em `Text`. |
| `style` | `StyleProp<ViewStyle>` | — | Estilo do contêiner. Aceita também os demais `ViewProps`. |

### O que ele mostra em cada estado

- **`pending`** com prazo no futuro: título, contagem "Expira em", QR e copia-e-cola.
- **`pending` com o prazo vencido**: esconde o QR e diz que está confirmando com o banco
  (`labels.confirming`). O app não marca como expirado sozinho: espera o backend.
- **Qualquer outro estado**: um `Alert` com o tom do estado (`paid` → sucesso, `failed` →
  perigo, `expired` → aviso...) e sem QR.

!!! info "De onde vem o QR"
    Quando `qr_code_base64` é um PNG em Base64 bem formado (o Mercado Pago preenche), o QR
    é essa imagem. Senão (a OpenPix manda uma URL ali, ou nada), o `PixCheckout` desenha o
    QR no próprio aparelho a partir do `br_code`, com o `QRCode` de
    `tempest-react-native-sdk/ui`, como o web SDK. Nos dois casos a linha copia-e-cola
    aparece embaixo. `qr_code_image_url` nunca é carregado.

!!! tip "Acessibilidade"
    O estado pendente é uma região `role="status"` com `accessibilityLiveRegion="polite"`, e a
    contagem tem `role="timer"`: o leitor de tela anuncia mudança de estado sem roubar o foco.
    O nome acessível do QR vem de `labels.qr`.

### Traduzir os textos

Dentro de um `I18nProvider` os textos seguem o idioma dele, e as chaves `tempest.pix.*`
do catálogo trocam cada frase (veja [i18n](i18n.md)). `locale="en"` fixa o inglês do
SDK sem provider. Para um texto seu, use `labels`, que vence os dois:

```tsx
import { PixCheckout, type PixCharge } from 'tempest-react-native-sdk/payments';

export function EnglishPixCheckout({ charge }: { charge: PixCharge }) {
  return (
    <PixCheckout
      charge={charge}
      labels={{
        qr: 'Pix QR code',
        copyHint: 'Or copy the Pix code and paste it in your bank app',
        copy: 'Copy code',
        copied: 'Copied',
        expiresIn: 'Expires in',
        confirming: 'Time is up. We are checking with the bank whether the payment arrived.',
        states: {
          pending: { title: 'Waiting for payment', description: 'Open your bank app and scan the QR code.' },
          paid: { title: 'Payment confirmed', description: 'We received your Pix. Thank you!' },
        },
      }}
    />
  );
}
```

`PixCheckoutLabels` tem `qr`, `copyHint`, `copy`, `copied`, `expiresIn`, `confirming` e
`states` (um `{ title, description }` por `PaymentStatus`). Estados não informados mantêm o
texto do idioma resolvido.

## Acompanhando a cobrança: `usePixCharge`

`usePixCharge(initial, options)` (de `tempest-react-native-sdk/hooks`) acompanha uma
cobrança Pix até o backend dizer que ela é final. O app **nunca** decide que um Pix foi
pago: o hook só repassa o que `refresh` / `subscribe` informam e para de consultar num
estado final. O uso completo, junto do `PixCheckout`, está em
[A tela do Pix](#a-tela-do-pix-pixcheckout).

| Opção | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `refresh` | `(signal: AbortSignal) => Promise<PixCharge>` | — | Relê a cobrança a cada `intervalMs`. |
| `subscribe` | `(emit) => () => void` | — | Push (SSE, WebSocket) em vez de polling. |
| `intervalMs` | `number` | `5000` | Período do polling. |

Retorna `{ charge, error }`. Uma atualização só é aceita se for da mesma cobrança, nunca
volta de um estado final, e uma cobrança `paid` só vai para `refunded` ou `charged_back`.
Uma falha mantém a última cobrança boa e aparece em `error`.

## `formatPixRemaining`

O formato padrão da contagem, exportado para quem monta a própria tela de Pix mostrar o
mesmo relógio: `mm:ss` abaixo de uma hora, `h:mm:ss` acima (um Pix pode durar 24 h).
Arredonda para cima, então o último segundo é `00:01`.

```tsx
import { Text } from 'react-native';

import { formatPixRemaining } from 'tempest-react-native-sdk/payments';

export function RemainingExamples() {
  return (
    <Text>
      {formatPixRemaining(65_000)} · {formatPixRemaining(3_725_000)}
    </Text>
  );
}
```

O primeiro mostra `01:05` e o segundo `1:02:05`.

## `isFinalPaymentStatus`

`true` para `paid`, `expired`, `cancelled`, `refunded`, `charged_back` e `failed`: o fluxo
que o pagador está olhando acabou e o polling pode parar. `pending`, `authorized`,
`in_analysis` e `unknown` ainda vão mudar.

```tsx
import { isFinalPaymentStatus, type PaymentStatus } from 'tempest-react-native-sdk/payments';

export function shouldKeepPolling(status: PaymentStatus): boolean {
  return !isFinalPaymentStatus(status);
}
```

## Resultado do cartão: `describeCardCharge`

O backend devolve um cartão recusado como `CardCharge` com `status: 'failed'` (o Mercado
Pago responde HTTP 402 e o backend lê isso como resultado). Recusa é **dado**, não
exceção. `describeCardCharge` transforma a cobrança no que o pagador deve ler:

```tsx
import {
  describeCardCharge,
  type CardCharge,
} from 'tempest-react-native-sdk/payments';
import { Alert, Button } from 'tempest-react-native-sdk/ui';

export function CardResult({ charge, onRetry }: { charge: CardCharge; onRetry: () => void }) {
  const outcome = describeCardCharge(charge);
  return (
    <>
      <Alert variant={outcome.tone} title={outcome.title} description={outcome.message} />
      {outcome.canRetry ? <Button label="Tentar outro cartão" onPress={onRetry} /> : null}
    </>
  );
}
```

`PaymentOutcome` traz `status`, `tone` (`PaymentOutcomeTone`, os mesmos valores do
`variant` do `Alert`), `title`, `message` e `canRetry`.

Regras que importam:

- O **status decide**; `status_detail` só refina a frase. `waiting_capture` chega como
  `authorized` e vira "reservado, não cobrado", nunca "pago".
- Um motivo de recusa só refina um `failed`, e um motivo de pendência só refina o que não é
  `failed`: a tela nunca mostra "recusado" e "reservado" juntos.
- Um `status_detail` desconhecido cai no texto genérico do status.

O segundo argumento sobrescreve frases por `status_detail`, mescladas sobre
`CARD_STATUS_DETAIL_MESSAGES` (a tabela PT-BR completa, exportada):

```tsx
import { CARD_STATUS_DETAIL_MESSAGES, describeCardCharge, type CardCharge } from 'tempest-react-native-sdk/payments';

export function describeInEnglish(charge: CardCharge): string {
  const known = Object.keys(CARD_STATUS_DETAIL_MESSAGES).length;
  const outcome = describeCardCharge(charge, {
    rejected_by_issuer: 'Your bank declined the payment. Try another card.',
    insufficient_amount: 'Not enough limit on this card.',
  });
  return `${outcome.message} (${known} known reasons)`;
}
```

O terceiro argumento é o idioma (`TempestLocale`, padrão `'pt-BR'`): inglês para
`en`/`en-*`, pt-BR para o resto. Ele vale para `title`, a frase genérica e as frases de
`status_detail` (tabela `tempest.cardCharge.*`); o segundo argumento continua vencendo:

```tsx
import { useI18n } from 'tempest-react-native-sdk/i18n';

const { locale } = useI18n();
const outcome = describeCardCharge(charge, {}, locale);
```

!!! info "Diferença do web"
    O web tem `useMercadoPagoCard`/`loadMercadoPago` para tokenizar o cartão no navegador.
    O nativo **não** tem esses dois: o SDK JS do Mercado Pago roda em navegador. Tokenize
    pelo SDK nativo do provedor ou por um WebView, e envie o `CardChargeRequest` ao seu
    backend; `describeCardCharge` funciona igual com a resposta.

## Recapitulando

- Tipos `snake_case` iguais ao backend; dinheiro em centavos.
- `PixCheckout` + `usePixCharge` (de `/hooks`) = tela de Pix completa e controlada.
- Sem `qr_code_base64` bem formado (OpenPix), o `PixCheckout` desenha o QR do `br_code`
  no aparelho; o copia-e-cola aparece sempre.
- `isFinalPaymentStatus` diz quando parar de acompanhar.
- `describeCardCharge` transforma recusa em texto; recusa é dado, não erro.
- Dados de Pix sem backend (QR estático, ler copia-e-cola): [/br](br.md).
