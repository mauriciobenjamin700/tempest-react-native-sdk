export { shareText } from '../share/shareCore';

/**
 * Builds the `https://wa.me/?text=…` deep link that lets the person pick the
 * chat. Ported from the web SDK `whatsAppShareUrl`; it opens WhatsApp with the
 * text typed, it never sends.
 *
 * @param text - Message to pre-fill. Empty opens a blank composer.
 * @returns The `wa.me` URL.
 */
export function whatsAppShareUrl(text: string): string {
  return text ? `https://wa.me/?text=${encodeURIComponent(text)}` : 'https://wa.me/';
}
