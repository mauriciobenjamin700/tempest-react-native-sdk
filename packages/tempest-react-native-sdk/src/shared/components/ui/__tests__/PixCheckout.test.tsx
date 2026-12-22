import { act, fireEvent, render } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import { Text } from 'react-native';

import type { PixCharge } from '../../../../services/payments/types';

import { PixCheckout } from '../PixCheckout';
import { qrImageSource } from '../PixCheckout/qrSource';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(() => Promise.resolve(true)) }));

const NOW = Date.parse('2026-11-14T12:00:00Z');
const PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

function charge(overrides: Partial<PixCharge> = {}): PixCharge {
  return {
    provider: 'mercado_pago',
    provider_charge_id: 'ORDTST01',
    reference: 'order-1042',
    amount_cents: 10964,
    currency: 'BRL',
    status: 'pending',
    provider_status: 'action_required',
    br_code: '00020101021226820014br.gov.bcb.pix6304ABCD',
    qr_code_base64: PNG,
    qr_code_image_url: null,
    end_to_end_id: null,
    expires_at: new Date(NOW + 15 * 60_000).toISOString(),
    paid_at: null,
    ...overrides,
  };
}

beforeEach(() => {
  jest.useFakeTimers({ now: NOW });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('PixCheckout', () => {
  test('shows the QR, the copia-e-cola and a countdown that ticks', async () => {
    const { getByRole, getByTestId, getByText } = await render(<PixCheckout charge={charge()} />);
    expect(getByRole('image', { name: 'QR code do Pix' }).props.source).toEqual([
      { uri: `data:image/png;base64,${PNG}` },
    ]);
    expect(getByTestId('pix-checkout-code')).toHaveTextContent(charge().br_code ?? '');
    expect(getByText('15:00')).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(61_000);
    });
    expect(getByText('13:59')).toBeTruthy();
  });

  test('copies the code and confirms it', async () => {
    const onCopied = jest.fn();
    const { getByRole } = await render(<PixCheckout charge={charge()} onCopied={onCopied} />);
    await act(async () => {
      fireEvent.press(getByRole('button', { name: 'Copiar código' }));
    });
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith(charge().br_code);
    expect(onCopied).toHaveBeenCalledTimes(1);
    expect(getByRole('button', { name: 'Copiado' })).toBeTruthy();
  });

  test('restarts the copied timer on every successful copy', async () => {
    const { getByRole } = await render(<PixCheckout charge={charge()} />);
    await act(async () => {
      fireEvent.press(getByRole('button', { name: 'Copiar código' }));
    });
    await act(async () => {
      jest.advanceTimersByTime(1500);
    });
    await act(async () => {
      fireEvent.press(getByRole('button', { name: 'Copiado' }));
    });
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(getByRole('button', { name: 'Copiado' })).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(getByRole('button', { name: 'Copiar código' })).toBeTruthy();
  });

  test('hides the QR and says it is confirming once the deadline passes', async () => {
    const { getByText, queryByTestId } = await render(<PixCheckout charge={charge()} />);
    await act(async () => {
      jest.advanceTimersByTime(16 * 60_000);
    });
    expect(queryByTestId('pix-checkout-code')).toBeNull();
    expect(getByText(/Estamos confirmando/)).toBeTruthy();
  });

  test('renders the final state with translated labels and the footer', async () => {
    const { getByText, queryByTestId } = await render(
      <PixCheckout
        charge={charge({ status: 'paid' })}
        labels={{ states: { paid: { title: 'Paid', description: 'Thanks' } } }}
        footer={<Text>gerar novo</Text>}
      />
    );
    expect(getByText('Paid')).toBeTruthy();
    expect(getByText('gerar novo')).toBeTruthy();
    expect(queryByTestId('pix-checkout-code')).toBeNull();
  });

  test('wraps a text footer in a Text so native does not throw', async () => {
    const { getByText } = await render(
      <PixCheckout charge={charge({ status: 'expired' })} footer="Gere um novo Pix" />
    );
    expect(getByText('Gere um novo Pix').type).toBe('Text');
  });

  test('swallows a clipboard rejection and keeps the idle label', async () => {
    (Clipboard.setStringAsync as jest.Mock).mockRejectedValueOnce(new Error('denied'));
    const onCopied = jest.fn();
    const { getByRole } = await render(<PixCheckout charge={charge()} onCopied={onCopied} />);
    await act(async () => {
      fireEvent.press(getByRole('button', { name: 'Copiar código' }));
    });
    expect(onCopied).not.toHaveBeenCalled();
    expect(getByRole('button', { name: 'Copiar código' })).toBeTruthy();
  });

  test('a new charge does not reuse the stale clock of an expired one', async () => {
    const view = await render(
      <PixCheckout charge={charge({ expires_at: new Date(NOW + 1000).toISOString() })} />
    );
    await act(async () => {
      jest.advanceTimersByTime(10 * 60_000);
    });
    jest.setSystemTime(NOW + 20 * 60_000);
    await view.rerender(
      <PixCheckout
        charge={charge({ expires_at: new Date(NOW + 15 * 60_000).toISOString() })}
      />
    );
    expect(view.queryByTestId('pix-checkout-code')).toBeNull();
  });

  test('draws the QR from br_code when no Base64 image came (OpenPix)', async () => {
    const { getByRole, getByTestId } = await render(
      <PixCheckout charge={charge({ qr_code_base64: null, qr_code_image_url: 'https://img.example/qr.png' })} />
    );
    const symbol = getByRole('image', { name: 'QR code do Pix' });
    expect(symbol.props.source).toBeUndefined();
    expect(getByTestId('pix-checkout-code')).toHaveTextContent(charge().br_code ?? '');
  });

  test('draws the QR from br_code instead of a malformed Base64 image', async () => {
    const { getByRole } = await render(<PixCheckout charge={charge({ qr_code_base64: 'x" onerror="alert(1)' })} />);
    expect(getByRole('image', { name: 'QR code do Pix' }).props.source).toBeUndefined();
  });

  test('qrImageSource rejects malformed Base64', () => {
    expect(qrImageSource('not base64!')).toBeNull();
    expect(qrImageSource(`data:image/png;base64,${PNG}`)).toBe(`data:image/png;base64,${PNG}`);
  });
});

describe('PixCheckout i18n', () => {
  test('speaks pt-BR with no provider and English under an en provider', async () => {
    const pt = await render(<PixCheckout charge={charge()} />);
    expect(pt.getByText('Aguardando pagamento')).toBeTruthy();
    const en = await render(withLocale('en', <PixCheckout charge={charge({ status: 'paid' })} />));
    expect(en.getByText('Payment confirmed')).toBeTruthy();
  });

  test('lets the catalog, the locale prop and the labels win in that order', async () => {
    const es = await render(withLocale('es', <PixCheckout charge={charge()} />, { es: { 'tempest.pix.pending.title': 'Esperando el pago' } }));
    expect(es.getByText('Esperando el pago')).toBeTruthy();
    const prop = await render(withLocale('pt-BR', <PixCheckout charge={charge()} locale="en" />));
    expect(prop.getByText('Waiting for payment')).toBeTruthy();
    const label = await render(
      withLocale('en', <PixCheckout charge={charge()} labels={{ states: { pending: { title: 'Pague', description: '-' } } }} />)
    );
    expect(label.getByText('Pague')).toBeTruthy();
  });
});
