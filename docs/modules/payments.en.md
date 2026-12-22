# Payments (`/payments`)

The Pix screen and the wording of a card result, speaking the same contract a backend
built with `tempest-fastapi-sdk` answers with. The app **never** decides something was
paid: it shows what the backend reports. 💸

```tsx
import { PixCheckout, describeCardCharge } from 'tempest-react-native-sdk/payments';
```

`/payments` has no optional peer. `PixCheckout` uses `expo-clipboard` and `expo-image`,
which are already required peers of the SDK (installed during
[installation](../installation.md)). It works in Expo Go.

## The contract coming from the backend

The types mirror the backend's Pydantic schemas, serialized with
`model_dump(mode='json')`: `snake_case` fields, ISO 8601 dates and **money as integer
cents**, never a `float`.

| Type | What it is |
| --- | --- |
| `PaymentStatus` | `'pending' \| 'authorized' \| 'paid' \| 'expired' \| 'cancelled' \| 'refunded' \| 'charged_back' \| 'in_analysis' \| 'failed' \| 'unknown'`. |
| `PixCharge` | A Pix charge: `provider`, `provider_charge_id`, `reference`, `amount_cents`, `currency`, `status`, `provider_status`, `br_code`, `qr_code_base64`, `qr_code_image_url`, `end_to_end_id`, `expires_at`, `paid_at`, `raw?`. |
| `CardChargeRequest` | Body to charge a tokenized card: `amount_cents`, `reference`, `card_token`, `payment_method_id`, `installments?`, `capture?`, `description?`, `payer?`. |
| `CardCharge` | A card charge: `status`, `status_detail`, `refunded_cents`, `installments`, `installment_amount_cents`, `payer_total_cents`... |
| `PaymentPayer` | `name`, `tax_id`, `email`, `phone` (all optional). |

!!! warning "`unknown` is a real state"
    The backend uses `unknown` for a provider state it does not classify yet. Show it as
    "we are checking", never as paid or declined.

## The Pix screen: `PixCheckout`

Amount, QR, copy-and-paste line with a copy button, countdown and the current state. Pair
it with `usePixCharge` (from `tempest-react-native-sdk/hooks`) to follow the charge until
a final state:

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

`usePixCharge` polls sequentially every `intervalMs` (default `5000`), stops at a final
state, keeps the last good charge when a read fails (exposing the failure as `error`) and
never lets a final state move back. For push instead of polling, pass
`subscribe: (emit) => cleanup` (SSE or WebSocket, see [/sse](sse.md) and
[/ws](websocket.md)).

### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `charge` | `PixCharge` | — | The charge as the backend reports it. Required. |
| `qrSize` | `number` | `220` | QR side in dp. |
| `labels` | `Partial<PixCheckoutLabels>` (with partial `states`) | `tempest.pix.*` keys | Strings merged over the defaults. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Language of the texts and the amount (`Money`). English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `formatRemaining` | `(ms: number) => string` | `formatPixRemaining` | Countdown format. |
| `onCopied` | `() => void` | — | Called after the copy-and-paste code reached the clipboard. |
| `footer` | `ReactNode` | — | Under the state, e.g. a "new Pix" button. Plain text is wrapped in a `Text`. |
| `style` | `StyleProp<ViewStyle>` | — | Container style. Other `ViewProps` are accepted too. |

### What it shows in each state

- **`pending`** with a future deadline: title, "Expira em" countdown, QR and
  copy-and-paste line.
- **`pending` past the deadline**: hides the QR and says it is confirming with the bank
  (`labels.confirming`). The app does not mark it expired by itself: it waits for the
  backend.
- **Any other state**: an `Alert` with the state's tone (`paid` → success, `failed` →
  danger, `expired` → warning...) and no QR.

!!! info "Where the QR comes from"
    When `qr_code_base64` is a well-formed Base64 PNG (Mercado Pago fills it), the QR is
    that image. Otherwise (OpenPix sends a URL there, or nothing), `PixCheckout` draws the
    QR on the device from `br_code`, with the `QRCode` of `tempest-react-native-sdk/ui`,
    like the web SDK. Either way the copy-and-paste line shows below it.
    `qr_code_image_url` is never loaded.

!!! tip "Accessibility"
    The pending state is a `role="status"` region with `accessibilityLiveRegion="polite"`,
    and the countdown has `role="timer"`: the screen reader announces state changes
    without stealing focus. The QR's accessible name comes from `labels.qr`.

### Translating the strings

Inside an `I18nProvider` the strings follow its language, and the catalog's
`tempest.pix.*` keys replace each sentence (see [i18n](i18n.md)). `locale="en"` pins
the SDK's English with no provider. For your own copy, use `labels`, which wins over
both:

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

`PixCheckoutLabels` has `qr`, `copyHint`, `copy`, `copied`, `expiresIn`, `confirming`
and `states` (one `{ title, description }` per `PaymentStatus`). States you leave out keep
the text of the resolved language.

## Following the charge: `usePixCharge`

`usePixCharge(initial, options)` (from `tempest-react-native-sdk/hooks`) follows a Pix
charge until the backend says it is final. The app **never** decides a Pix was paid: the
hook only relays what `refresh` / `subscribe` report and stops polling at a final state.
The full usage, together with `PixCheckout`, is in
[The Pix screen](#the-pix-screen-pixcheckout).

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `refresh` | `(signal: AbortSignal) => Promise<PixCharge>` | — | Re-reads the charge every `intervalMs`. |
| `subscribe` | `(emit) => () => void` | — | Push (SSE, WebSocket) instead of polling. |
| `intervalMs` | `number` | `5000` | Polling period. |

Returns `{ charge, error }`. An update is only accepted if it is for the same charge, it
never moves back from a final state, and a `paid` charge only moves to `refunded` or
`charged_back`. A failure keeps the last good charge and shows up in `error`.

## `formatPixRemaining`

The countdown's default format, exported so an app rendering its own Pix screen shows the
same clock: `mm:ss` under one hour, `h:mm:ss` above (a Pix can live 24 h). It rounds up,
so the last second reads `00:01`.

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

The first shows `01:05` and the second `1:02:05`.

## `isFinalPaymentStatus`

`true` for `paid`, `expired`, `cancelled`, `refunded`, `charged_back` and `failed`: the
flow the payer is looking at is over and polling can stop. `pending`, `authorized`,
`in_analysis` and `unknown` will still move.

```tsx
import { isFinalPaymentStatus, type PaymentStatus } from 'tempest-react-native-sdk/payments';

export function shouldKeepPolling(status: PaymentStatus): boolean {
  return !isFinalPaymentStatus(status);
}
```

## Card result: `describeCardCharge`

The backend returns a declined card as a `CardCharge` with `status: 'failed'` (Mercado
Pago answers HTTP 402 and the backend reads it as a result). A decline is **data**, not an
exception. `describeCardCharge` turns the charge into what the payer should read:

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

`PaymentOutcome` carries `status`, `tone` (`PaymentOutcomeTone`, the same values as the
`Alert`'s `variant`), `title`, `message` and `canRetry`.

Rules that matter:

- The **status decides**; `status_detail` only refines the sentence. `waiting_capture`
  arrives as `authorized` and reads "reserved, not charged", never "paid".
- A decline reason only refines a `failed` charge, and a pending reason only a non-`failed`
  one: the screen never shows "declined" and "reserved" together.
- An unknown `status_detail` falls back to the status's generic text.

The second argument overrides sentences per `status_detail`, merged over
`CARD_STATUS_DETAIL_MESSAGES` (the full PT-BR table, exported):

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

The third argument is the language (`TempestLocale`, default `'pt-BR'`): English for
`en`/`en-*`, pt-BR otherwise. It covers `title`, the generic sentence and the
`status_detail` sentences (the `tempest.cardCharge.*` table); the second argument still
wins:

```tsx
import { useI18n } from 'tempest-react-native-sdk/i18n';

const { locale } = useI18n();
const outcome = describeCardCharge(charge, {}, locale);
```

!!! info "Difference from web"
    The web has `useMercadoPagoCard`/`loadMercadoPago` to tokenize the card in the browser.
    Native has **neither**: Mercado Pago's JS SDK runs in a browser. Tokenize with the
    provider's native SDK or a WebView, and send the `CardChargeRequest` to your backend;
    `describeCardCharge` works the same with the response.

## Recap

- `snake_case` types identical to the backend; money in cents.
- `PixCheckout` + `usePixCharge` (from `/hooks`) = a complete, controlled Pix screen.
- Without a well-formed `qr_code_base64` (OpenPix), `PixCheckout` draws the QR from
  `br_code` on the device; the copy-and-paste line always shows.
- `isFinalPaymentStatus` says when to stop following.
- `describeCardCharge` turns a decline into text; a decline is data, not an error.
- Pix data without a backend (static QR, reading a pasted code): [/br](br.md).
