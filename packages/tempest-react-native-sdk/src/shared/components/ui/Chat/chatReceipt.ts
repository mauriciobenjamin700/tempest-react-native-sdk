import type { ChatMessage, ChatReceipt } from './chatGroups';

/** What the ticks on an outgoing message say. */
export type ChatReceiptState = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

/**
 * Resolves the tick state of an outgoing message. Per-recipient counts win
 * over `status`, with "all" thresholds: `read` only when everyone read it.
 * `failed` and `sending` always come from `status`. Same rules as the web SDK.
 *
 * @param message - The message being rendered.
 * @returns The tick state, or `null` when there is nothing to show.
 */
export function resolveReceiptState(message: ChatMessage): ChatReceiptState | null {
  if (message.status === 'failed' || message.status === 'sending') return message.status;
  const receipt = message.receipt;
  if (!receipt || receipt.totalRecipients <= 0) return message.status ?? null;
  if (receipt.readBy >= receipt.totalRecipients) return 'read';
  if (receipt.deliveredTo >= receipt.totalRecipients) return 'delivered';
  return message.status ?? 'sent';
}

/**
 * The sentence for a receipt, used as the accessibility label of the ticks.
 * Partial counts are spelled out ("delivered to 3 of 9").
 *
 * @param receipt - Per-recipient counts.
 * @param strings - Sentences; partial ones are functions of the counts.
 * @returns One sentence describing delivery and reading.
 */
export function receiptLabel(
  receipt: ChatReceipt,
  strings: {
    deliveredAll: string;
    deliveredSome: (delivered: number, total: number) => string;
    readAll: string;
    readSome: (read: number, total: number) => string;
  }
): string {
  const { deliveredTo, readBy, totalRecipients } = receipt;
  if (readBy >= totalRecipients) return strings.readAll;
  if (readBy > 0) return strings.readSome(readBy, totalRecipients);
  if (deliveredTo >= totalRecipients) return strings.deliveredAll;
  return strings.deliveredSome(deliveredTo, totalRecipients);
}
