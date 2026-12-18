import { useEffect, useState } from 'react';

import {
  isFinalPaymentStatus,
  type PaymentStatus,
  type PixCharge,
} from '../../services/payments/types';
import { useLatestRef } from './useLatestRef';

/** Options of {@link usePixCharge}. Same as the web SDK. */
export interface UsePixChargeOptions {
  /**
   * Re-reads the charge from your backend. Called every `intervalMs` until the
   * charge is final; the signal aborts on unmount or when the charge changes.
   */
  refresh?: (signal: AbortSignal) => Promise<PixCharge>;
  /** Pushes updates instead of polling (SSE, WebSocket). Returns its own cleanup. */
  subscribe?: (emit: (charge: PixCharge) => void) => () => void;
  /** Poll period in ms. Default `5000`. */
  intervalMs?: number;
}

/** Return value of {@link usePixCharge}. */
export interface UsePixChargeResult {
  /** The latest charge the backend reported. */
  charge: PixCharge;
  /** The last `refresh` failure, cleared by the next success. Polling continues after it. */
  error: Error | null;
}

const AFTER_PAID: ReadonlySet<PaymentStatus> = new Set<PaymentStatus>([
  'paid',
  'refunded',
  'charged_back',
]);

/**
 * Identity of a charge: its id is only unique within its provider.
 *
 * @param charge - The charge.
 * @returns A stable key.
 */
function chargeKey(charge: PixCharge): string {
  return JSON.stringify([charge.provider, charge.provider_charge_id]);
}

/**
 * Whether an update may replace the charge on screen: same charge, never a
 * final state moving back, and a `paid` charge only to `refunded` or
 * `charged_back` (a late `expired` is a race, not news).
 *
 * @param current - The charge on screen.
 * @param next - The update.
 * @returns Whether to accept it.
 */
function accepts(current: PixCharge, next: PixCharge): boolean {
  if (next.provider !== current.provider) return false;
  if (next.provider_charge_id !== current.provider_charge_id) return false;
  if (current.status === 'paid') return AFTER_PAID.has(next.status);
  return !(isFinalPaymentStatus(current.status) && !isFinalPaymentStatus(next.status));
}

/**
 * Follow a Pix charge until the backend says it is final. Same API as the
 * web SDK.
 *
 * The app never decides that a Pix was paid: this hook only relays what
 * `refresh`/`subscribe` report, and stops polling at a final status. Polling
 * is sequential, a failed read keeps the last good charge and is exposed as
 * `error`, and passing a different charge restarts the follow.
 *
 * @param initial - The charge as created.
 * @param options - `refresh`, `subscribe` and the poll period.
 * @returns The latest charge and the last read error.
 *
 * @example
 * const { charge } = usePixCharge(created, {
 *   refresh: (signal) => api.get<PixCharge>(`/api/pix/${created.provider_charge_id}`, { signal }),
 * });
 * return <PixCheckout charge={charge} />;
 */
export function usePixCharge(
  initial: PixCharge,
  options: UsePixChargeOptions = {}
): UsePixChargeResult {
  const { intervalMs = 5000 } = options;
  const [state, setState] = useState<{ charge: PixCharge; error: Error | null }>({
    charge: initial,
    error: null,
  });
  const initialKey = chargeKey(initial);
  const [followed, setFollowed] = useState(initialKey);
  const sourcesRef = useLatestRef({ refresh: options.refresh, subscribe: options.subscribe });
  const charge = followed === initialKey ? state.charge : initial;

  if (followed !== initialKey) {
    setFollowed(initialKey);
    setState({ charge: initial, error: null });
  }

  const id = chargeKey(charge);
  const final = isFinalPaymentStatus(charge.status);

  useEffect(() => {
    const { subscribe } = sourcesRef.current;
    if (subscribe === undefined) return undefined;
    return subscribe((next) =>
      setState((current) =>
        accepts(current.charge, next) ? { charge: next, error: null } : current
      )
    );
  }, [id, sourcesRef]);

  useEffect(() => {
    if (final || sourcesRef.current.refresh === undefined) return undefined;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = (): void => {
      const refresh = sourcesRef.current.refresh;
      if (refresh === undefined) return;
      refresh(controller.signal)
        .then((next) => {
          if (controller.signal.aborted) return;
          setState((current) =>
            accepts(current.charge, next) ? { charge: next, error: null } : current
          );
        })
        .catch((reason: unknown) => {
          if (controller.signal.aborted) return;
          const error = reason instanceof Error ? reason : new Error(String(reason));
          setState((current) => ({ ...current, error }));
        })
        .finally(() => {
          if (!controller.signal.aborted) timer = setTimeout(tick, intervalMs);
        });
    };
    timer = setTimeout(tick, intervalMs);
    return () => {
      controller.abort();
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [id, final, intervalMs, sourcesRef]);

  return { charge, error: followed === initialKey ? state.error : null };
}
