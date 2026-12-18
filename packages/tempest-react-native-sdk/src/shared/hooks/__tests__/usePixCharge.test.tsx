import { act, renderHook } from '@testing-library/react-native';

import type { PixCharge } from '../../../services/payments/types';
import { usePixCharge } from '../usePixCharge';

const CHARGE: PixCharge = {
  provider: 'mercado_pago',
  provider_charge_id: 'ORDTST01',
  reference: 'order-1042',
  amount_cents: 10964,
  currency: 'BRL',
  status: 'pending',
  provider_status: 'action_required',
  br_code: '00020101021226...6304ABCD',
  qr_code_base64: null,
  qr_code_image_url: null,
  end_to_end_id: null,
  expires_at: null,
  paid_at: null,
};

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

async function advance(ms: number): Promise<void> {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

describe('usePixCharge', () => {
  test('polls until the backend says paid, then stops', async () => {
    const answers: PixCharge[] = [CHARGE, { ...CHARGE, status: 'paid' }];
    const refresh = jest.fn(() => Promise.resolve(answers.shift() ?? CHARGE));
    const { result } = await renderHook(() => usePixCharge(CHARGE, { refresh, intervalMs: 1000 }));
    expect(refresh).not.toHaveBeenCalled();
    await advance(1000);
    expect(result.current.charge.status).toBe('pending');
    await advance(1000);
    expect(result.current.charge.status).toBe('paid');
    await advance(5000);
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  test('keeps the last charge on a failed read and keeps polling', async () => {
    const refresh = jest
      .fn<Promise<PixCharge>, [AbortSignal]>()
      .mockRejectedValueOnce(new Error('502'))
      .mockResolvedValueOnce({ ...CHARGE, status: 'expired' });
    const { result } = await renderHook(() => usePixCharge(CHARGE, { refresh, intervalMs: 1000 }));
    await advance(1000);
    expect(result.current.error?.message).toBe('502');
    expect(result.current.charge.status).toBe('pending');
    await advance(1000);
    expect(result.current.error).toBeNull();
    expect(result.current.charge.status).toBe('expired');
  });

  test('ignores a late expired after paid and updates of another charge', async () => {
    let emit: (charge: PixCharge) => void = () => undefined;
    const subscribe = jest.fn((next: (charge: PixCharge) => void) => {
      emit = next;
      return () => undefined;
    });
    const { result } = await renderHook(() => usePixCharge(CHARGE, { subscribe }));
    await act(async () => emit({ ...CHARGE, provider_charge_id: 'OTHER', status: 'paid' }));
    expect(result.current.charge.status).toBe('pending');
    await act(async () => emit({ ...CHARGE, status: 'paid' }));
    await act(async () => emit({ ...CHARGE, status: 'expired' }));
    expect(result.current.charge.status).toBe('paid');
    await act(async () => emit({ ...CHARGE, status: 'refunded' }));
    expect(result.current.charge.status).toBe('refunded');
  });

  test('restarts the follow when a different charge is passed', async () => {
    const { result, rerender } = await renderHook(
      ({ charge }: { charge: PixCharge }) => usePixCharge(charge),
      { initialProps: { charge: CHARGE } }
    );
    const next = { ...CHARGE, provider_charge_id: 'ORD2', status: 'paid' as const };
    await rerender({ charge: next });
    expect(result.current.charge.provider_charge_id).toBe('ORD2');
  });
});
