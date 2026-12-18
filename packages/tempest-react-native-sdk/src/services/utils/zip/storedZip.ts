const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

/**
 * Incremental CRC-32 (IEEE 802.3), the checksum every zip entry carries.
 *
 * @param bytes - Next chunk.
 * @param crc - Running value from the previous chunk (start with `0`).
 * @returns The updated CRC.
 */
export function crc32(bytes: Uint8Array, crc = 0): number {
  let c = ~crc >>> 0;
  for (let i = 0; i < bytes.length; i += 1) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return ~c >>> 0;
}

/** One file already read into memory, with its checksum. */
export interface StoredZipFile {
  name: Uint8Array;
  data: Uint8Array;
  crc: number;
}

const DOS_DATE_1980 = 0x21;
const UTF8_FLAG = 0x0800;

/**
 * Little-endian header writer.
 *
 * @param size - Header length in bytes.
 * @returns The buffer and a writer of 16/32-bit fields.
 */
function header(size: number): { bytes: Uint8Array; put: (offset: number, value: number, width: 2 | 4) => void } {
  const bytes = new Uint8Array(size);
  const view = new DataView(bytes.buffer);
  return {
    bytes,
    put: (offset, value, width) =>
      width === 2 ? view.setUint16(offset, value, true) : view.setUint32(offset, value >>> 0, true),
  };
}

/**
 * Serializes files as a zip archive with every entry STORED (method 0, no
 * compression) and UTF-8 names. No zip64: the whole archive must stay under
 * 4 GiB, far above what a phone holds in memory anyway.
 *
 * @param files - Entries in order.
 * @returns The archive bytes.
 */
export function buildStoredZip(files: readonly StoredZipFile[]): Uint8Array {
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const local = header(30);
    local.put(0, 0x04034b50, 4);
    local.put(4, 20, 2);
    local.put(6, UTF8_FLAG, 2);
    local.put(12, DOS_DATE_1980, 2);
    local.put(14, file.crc, 4);
    local.put(18, file.data.length, 4);
    local.put(22, file.data.length, 4);
    local.put(26, file.name.length, 2);
    const entry = header(46);
    entry.put(0, 0x02014b50, 4);
    entry.put(4, 20, 2);
    entry.put(6, 20, 2);
    entry.put(8, UTF8_FLAG, 2);
    entry.put(14, DOS_DATE_1980, 2);
    entry.put(16, file.crc, 4);
    entry.put(20, file.data.length, 4);
    entry.put(24, file.data.length, 4);
    entry.put(28, file.name.length, 2);
    entry.put(42, offset, 4);
    parts.push(local.bytes, file.name, file.data);
    central.push(entry.bytes, file.name);
    offset += 30 + file.name.length + file.data.length;
  }
  const centralSize = central.reduce((sum, part) => sum + part.length, 0);
  const end = header(22);
  end.put(0, 0x06054b50, 4);
  end.put(8, files.length, 2);
  end.put(10, files.length, 2);
  end.put(12, centralSize, 4);
  end.put(16, offset, 4);
  const all = [...parts, ...central, end.bytes];
  const out = new Uint8Array(all.reduce((sum, part) => sum + part.length, 0));
  let cursor = 0;
  for (const part of all) {
    out.set(part, cursor);
    cursor += part.length;
  }
  return out;
}
