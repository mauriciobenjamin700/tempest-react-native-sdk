import { dayLabel, groupMessages, typingLabel, CHAT_STRINGS, type ChatMessage } from '../chatGroups';
import { receiptLabel, resolveReceiptState } from '../chatReceipt';

const base = new Date(2026, 4, 10, 10, 0).getTime();

function msg(id: string, authorId: string, offsetMin: number, extra: Partial<ChatMessage> = {}): ChatMessage {
  return { id, authorId, sentAt: base + offsetMin * 60_000, body: id, ...extra };
}

describe('groupMessages', () => {
  test('groups by author within the window and inserts day headings', () => {
    const sections = groupMessages({
      currentUserId: 'me',
      messages: [msg('1', 'ana', 0), msg('2', 'ana', 2), msg('3', 'me', 3), msg('4', 'me', 20), msg('5', 'me', 24 * 60)],
    });
    expect(sections.map((s) => (s.kind === 'day' ? 'day' : `${s.authorId}:${s.messages.length}:${s.own}`))).toEqual([
      'day',
      'ana:2:false',
      'me:1:true',
      'me:1:true',
      'day',
      'me:1:true',
    ]);
  });
});

describe('labels', () => {
  test('typingLabel phrases one, two and many', () => {
    const pt = CHAT_STRINGS['pt-BR'];
    expect(typingLabel([], pt)).toBeNull();
    expect(typingLabel(['Ana'], pt)).toBe('Ana está digitando…');
    expect(typingLabel(['Ana', 'Bia'], CHAT_STRINGS.en)).toBe('Ana and Bia are typing…');
    expect(typingLabel(['a', 'b', 'c'], pt)).toBe('3 pessoas estão digitando…');
  });

  test('dayLabel says today and yesterday relative to now', () => {
    const midnight = new Date(2026, 4, 10).getTime();
    expect(dayLabel(midnight, { now: base })).toBe('Hoje');
    expect(dayLabel(midnight - 86_400_000, { now: base, locale: 'en' })).toBe('Yesterday');
  });
});

describe('receipts', () => {
  test('counts win over status with all-thresholds', () => {
    expect(resolveReceiptState(msg('1', 'me', 0, { status: 'failed' }))).toBe('failed');
    expect(resolveReceiptState(msg('1', 'me', 0, { status: 'sent', receipt: { deliveredTo: 3, readBy: 3, totalRecipients: 3 } }))).toBe('read');
    expect(resolveReceiptState(msg('1', 'me', 0, { status: 'sent', receipt: { deliveredTo: 3, readBy: 1, totalRecipients: 3 } }))).toBe('delivered');
    expect(resolveReceiptState(msg('1', 'me', 0, { receipt: { deliveredTo: 1, readBy: 0, totalRecipients: 3 } }))).toBe('sent');
    expect(resolveReceiptState(msg('1', 'me', 0))).toBeNull();
  });

  test('receiptLabel spells partial counts', () => {
    const strings = {
      deliveredAll: 'all',
      deliveredSome: (d: number, t: number) => `d ${d}/${t}`,
      readAll: 'read all',
      readSome: (r: number, t: number) => `r ${r}/${t}`,
    };
    expect(receiptLabel({ deliveredTo: 2, readBy: 1, totalRecipients: 4 }, strings)).toBe('r 1/4');
    expect(receiptLabel({ deliveredTo: 2, readBy: 0, totalRecipients: 4 }, strings)).toBe('d 2/4');
  });
});
