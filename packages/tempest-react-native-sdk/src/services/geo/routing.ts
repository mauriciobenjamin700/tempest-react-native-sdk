import { durationFactor } from './estimate';
import type { Coordinate, TravelEstimate, TravelMode } from './types';

/**
 * Pluggable routing backend. A backend turns two coordinates into a
 * {@link TravelEstimate}. Mirrors the `RoutingBackend` protocol from
 * `tempest-fastapi-sdk` so client and server share the same contract.
 *
 * Implement this to route against your own self-hosted engine (OSRM, Valhalla,
 * GraphHopper). The offline {@link estimateTravel} heuristic satisfies the same
 * shape without any network.
 */
export interface RoutingBackend {
  route: (
    origin: Coordinate,
    destination: Coordinate,
    options?: { mode?: TravelMode },
  ) => Promise<TravelEstimate>;
}

/** Options for {@link createOSRMBackend}. */
export interface OSRMBackendOptions {
  /**
   * Base URL of an **OSRM** HTTP server. There is no default on purpose — this
   * SDK ships no external endpoint. Point it at a routing engine **you host**.
   */
  baseUrl: string;
  /** `fetch` implementation. Default: the global `fetch`. */
  fetch?: typeof globalThis.fetch;
  /** Per-mode duration multipliers applied over the car profile. */
  modeDurationFactors?: Partial<Record<TravelMode, number>>;
}

/**
 * Thrown by a {@link RoutingBackend} built with {@link createOSRMBackend} when
 * the route cannot be computed: the request never reached the server (network
 * failure, `status` undefined), the server answered non-2xx (`status` set), or
 * it answered without a usable route (`code` set to OSRM's code, such as
 * `"NoRoute"`). The original failure, when there is one, is kept in `cause`.
 */
export class RoutingError extends Error {
  /** HTTP status of the answer; `undefined` when the request never got one. */
  readonly status?: number;
  /** OSRM's `code` from the answer body, when the body had one. */
  readonly code?: string;

  /**
   * @param message - What went wrong.
   * @param details - The HTTP `status`, the OSRM `code` and the underlying `cause`.
   */
  constructor(message: string, details: { status?: number; code?: string; cause?: unknown } = {}) {
    super(message, details.cause === undefined ? undefined : { cause: details.cause });
    this.name = 'RoutingError';
    this.status = details.status;
    this.code = details.code;
  }
}

interface OSRMRoute {
  distance: number;
  duration: number;
}

interface OSRMResponse {
  code?: string;
  routes?: OSRMRoute[];
}

/**
 * Build a {@link RoutingBackend} backed by an OSRM server **you host**. OSRM
 * only serves a driving profile, so motorcycle/bus durations are derived by
 * scaling the car duration through {@link durationFactor} — same approach as
 * the FastAPI SDK's `OSRMBackend`.
 *
 * !!! warning
 *     This makes a network request to `baseUrl`. It is opt-in: nothing in the
 *     SDK calls it unless you construct it and pass your own server URL. For a
 *     zero-network estimate, use {@link estimateTravel} instead.
 *
 * `route()` rejects with a {@link RoutingError}: with `status` when the server
 * answers non-2xx (an HTML error page from a proxy included), with `code` when
 * OSRM answers without a route, and without `status` on a network failure.
 *
 * @param options - Server URL, optional `fetch`, per-mode factors.
 * @returns A backend whose `route()` queries OSRM.
 * @throws {RoutingError} From `route()`, as described above.
 *
 * @example
 * const backend = createOSRMBackend({ baseUrl: "https://osrm.internal" });
 * const estimate = await backend.route(
 *     { latitude: -23.5505, longitude: -46.6333 },
 *     { latitude: -23.5614, longitude: -46.6559 },
 *     { mode: "car" },
 * );
 */
export function createOSRMBackend(options: OSRMBackendOptions): RoutingBackend {
  const { baseUrl, fetch = globalThis.fetch, modeDurationFactors } = options;
  const trimmedBaseUrl = baseUrl.replace(/\/+$/, '');

  return {
    async route(origin, destination, routeOptions = {}): Promise<TravelEstimate> {
      const mode = routeOptions.mode ?? 'car';
      const coords = `${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}`;
      const url = `${trimmedBaseUrl}/route/v1/driving/${coords}?overview=false`;

      let response: Response;
      try {
        response = await fetch(url);
      } catch (cause) {
        throw new RoutingError(`OSRM request failed: ${String(cause)}`, { cause });
      }

      const { status } = response;
      if (!response.ok) {
        const body = (await response.json().catch(() => undefined)) as OSRMResponse | undefined;
        const code = typeof body?.code === 'string' ? body.code : undefined;
        const suffix = code ? ` (code: ${code})` : '';
        throw new RoutingError(`OSRM request failed with HTTP ${status}${suffix}`, { status, code });
      }

      let payload: OSRMResponse;
      try {
        payload = (await response.json()) as OSRMResponse;
      } catch (cause) {
        throw new RoutingError(`OSRM request failed: invalid JSON (${String(cause)})`, { status, cause });
      }

      const route = payload.routes?.[0];
      if (payload.code !== 'Ok' || !route) {
        throw new RoutingError(`OSRM returned no route (code: ${payload.code ?? 'unknown'})`, {
          status,
          code: payload.code,
        });
      }

      const distanceKm = route.distance / 1000.0;
      const carMinutes = route.duration / 60.0;
      const durationMinutes = carMinutes * durationFactor(mode, modeDurationFactors);

      return {
        mode,
        distance_km: distanceKm,
        duration_minutes: durationMinutes,
        source: 'osrm',
      };
    },
  };
}
