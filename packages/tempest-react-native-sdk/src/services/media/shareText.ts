/**
 * Folds a link into the message text, once.
 *
 * Ported from the web SDK `shareText`: a `wa.me` link and most native share
 * targets only carry a message, so the link has to live inside it. A text that
 * already contains the link is returned unchanged.
 *
 * @param text - The message, possibly empty.
 * @param url - The link to carry, possibly empty.
 * @returns `text` and `url` joined by a line break, or whichever one exists.
 */
export function shareText(text: string | undefined, url: string | undefined): string {
  if (!url) {
    return text ?? '';
  }
  if (!text) {
    return url;
  }
  return text.includes(url) ? text : `${text}\n${url}`;
}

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
