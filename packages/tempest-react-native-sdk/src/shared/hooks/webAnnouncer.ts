/** Politeness of an announcement. Mirrors the web SDK's `AnnouncePoliteness`. */
export type AnnouncePoliteness = 'polite' | 'assertive';

const CLEAR_AFTER_MS = 7_000;

const HIDDEN_STYLE: Record<string, string> = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  margin: '-1px',
  padding: '0',
  border: '0',
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
};

interface Regions {
  polite: HTMLElement;
  assertive: HTMLElement;
}

let regions: Regions | null = null;
const timers = new Set<ReturnType<typeof setTimeout>>();

function createRegion(politeness: AnnouncePoliteness): HTMLElement {
  const node = document.createElement('div');
  if (politeness === 'polite') node.setAttribute('role', 'status');
  node.setAttribute('aria-live', politeness);
  node.setAttribute('aria-atomic', 'true');
  node.setAttribute('data-tempest-announcer', politeness);
  Object.assign(node.style, HIDDEN_STYLE);
  document.body.appendChild(node);
  return node;
}

/**
 * Gets (or creates) the shared pair of DOM live regions used on the web.
 * Ported from the web SDK: two fixed regions instead of one with a switched
 * `aria-live`, replaced as a pair when either was detached. Internal.
 *
 * @returns The regions, or `null` without a document.
 */
export function ensureWebRegions(): Regions | null {
  if (typeof document === 'undefined' || !document.body) return null;
  if (regions && regions.polite.isConnected && regions.assertive.isConnected) return regions;
  regions?.polite.remove();
  regions?.assertive.remove();
  regions = { polite: createRegion('polite'), assertive: createRegion('assertive') };
  return regions;
}

/**
 * Writes a message into the web live region as a fresh node, so the same
 * string twice is announced twice, and removes it after a retention window.
 * Internal.
 *
 * @param message Text to announce.
 * @param politeness Which region.
 * @returns Whether a document was available.
 */
export function announceOnWeb(message: string, politeness: AnnouncePoliteness): boolean {
  const pair = ensureWebRegions();
  if (!pair) return false;
  const region = politeness === 'assertive' ? pair.assertive : pair.polite;
  region.replaceChildren();
  const item = document.createElement('div');
  item.textContent = message;
  region.appendChild(item);
  const timer = setTimeout(() => {
    timers.delete(timer);
    if (item.isConnected) item.remove();
  }, CLEAR_AFTER_MS);
  timers.add(timer);
  return true;
}

/** Removes the web regions and cancels pending cleanups. Internal. */
export function clearWebRegions(): void {
  timers.forEach((timer) => clearTimeout(timer));
  timers.clear();
  regions?.polite.remove();
  regions?.assertive.remove();
  regions = null;
}
