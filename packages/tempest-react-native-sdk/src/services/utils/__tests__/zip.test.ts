import { createZip } from '../zip/createZip';
import { writeXlsx } from '../zip/writeXlsx';

import { crc32 } from '../zip/storedZip';

function readZip(bytes: Uint8Array): Record<string, string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocd = bytes.length - 22;
  expect(view.getUint32(eocd, true)).toBe(0x06054b50);
  const count = view.getUint16(eocd + 10, true);
  let cursor = view.getUint32(eocd + 16, true);
  const decoder = new TextDecoder();
  const files: Record<string, string> = {};
  for (let i = 0; i < count; i += 1) {
    expect(view.getUint32(cursor, true)).toBe(0x02014b50);
    const size = view.getUint32(cursor + 20, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const local = view.getUint32(cursor + 42, true);
    const name = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength));
    expect(view.getUint32(local, true)).toBe(0x04034b50);
    const start = local + 30 + view.getUint16(local + 26, true);
    const data = bytes.subarray(start, start + size);
    expect(crc32(data)).toBe(view.getUint32(cursor + 16, true));
    files[name] = decoder.decode(data);
    cursor += 46 + nameLength;
  }
  return files;
}

describe('createZip', () => {
  test('crc32 matches the standard check value', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });

  test('archives text, bytes and blob-like entries and reports progress', async () => {
    const onProgress = jest.fn();
    const blobLike = { arrayBuffer: async () => new TextEncoder().encode('blob').buffer } as unknown as Blob;
    const zip = await createZip(
      [
        { path: 'leia-me.txt', data: 'Olá' },
        { path: 'fotos/a.bin', data: new Uint8Array([104, 105]) },
        { path: 'b.txt', data: blobLike },
      ],
      { onProgress }
    );
    expect(readZip(zip)).toEqual({ 'leia-me.txt': 'Olá', 'fotos/a.bin': 'hi', 'b.txt': 'blob' });
    expect(onProgress).toHaveBeenLastCalledWith({ loaded: 10, total: 10 });
  });

  test.each(['../x', '/abs', 'C:/x', 'a\\b', 'a/\u2215../x', '．．/x', 'a/.. /b', 'a\u0000'])(
    'refuses the unsafe path %j',
    async (path) => {
      await expect(createZip([{ path, data: 'x' }])).rejects.toThrow(TypeError);
    }
  );

  test('refuses empty and duplicate paths', async () => {
    await expect(createZip([{ path: '', data: 'x' }])).rejects.toThrow('empty path');
    await expect(createZip([{ path: 'a', data: 'x' }, { path: 'a', data: 'y' }])).rejects.toThrow('duplicate');
  });

  test('stops with the abort reason', async () => {
    const controller = new AbortController();
    controller.abort(new Error('cancelado'));
    await expect(createZip([{ path: 'a', data: 'x' }], { signal: controller.signal })).rejects.toThrow('cancelado');
  });
});

describe('writeXlsx', () => {
  test('writes a workbook with typed cells', () => {
    const files = readZip(writeXlsx(['Nome', 'Nota'], [['Ada & <Bia>', 99], ['Alan', null]]));
    expect(Object.keys(files)).toEqual([
      '[Content_Types].xml',
      '_rels/.rels',
      'xl/workbook.xml',
      'xl/_rels/workbook.xml.rels',
      'xl/worksheets/sheet1.xml',
    ]);
    const sheet = files['xl/worksheets/sheet1.xml'];
    expect(sheet).toContain('<dimension ref="A1:B3"/>');
    expect(sheet).toContain('<c r="A2" t="inlineStr"><is><t xml:space="preserve">Ada &amp; &lt;Bia&gt;</t></is></c>');
    expect(sheet).toContain('<c r="B2" t="n"><v>99</v></c>');
    expect(sheet).toContain('<c r="B3" t="inlineStr"><is><t></t></is></c>');
  });
});
