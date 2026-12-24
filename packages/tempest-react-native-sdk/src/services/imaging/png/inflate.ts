import { ImageDecodeError } from '../exceptions';

const MAX_BITS = 15;

const LENGTH_BASE = [
  3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131,
  163, 195, 227, 258,
];
const LENGTH_EXTRA = [
  0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0,
];
const DIST_BASE = [
  1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049,
  3073, 4097, 6145, 8193, 12289, 16385, 24577,
];
const DIST_EXTRA = [
  0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13,
  13,
];
const CODE_LENGTH_ORDER = [
  16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15,
];

interface HuffmanTable {
  readonly counts: Int32Array;
  readonly firstCode: Int32Array;
  readonly firstSymbol: Int32Array;
  readonly symbols: Int32Array;
}

class BitReader {
  private bytePos = 0;
  private bitBuf = 0;
  private bitCount = 0;

  constructor(
    private readonly input: Uint8Array,
    startOffset: number,
  ) {
    this.bytePos = startOffset;
  }

  readBits(count: number): number {
    while (this.bitCount < count) {
      if (this.bytePos >= this.input.length) {
        throw new ImageDecodeError('Unexpected end of zlib stream.');
      }
      this.bitBuf |= this.input[this.bytePos++]! << this.bitCount;
      this.bitCount += 8;
    }
    const value = this.bitBuf & ((1 << count) - 1);
    this.bitBuf >>>= count;
    this.bitCount -= count;
    return value;
  }

  alignToByte(): void {
    this.bitBuf = 0;
    this.bitCount = 0;
  }

  readBytes(count: number, target: Uint8Array, targetOffset: number): void {
    if (this.bytePos + count > this.input.length) {
      throw new ImageDecodeError('Unexpected end of zlib stored block.');
    }
    target.set(this.input.subarray(this.bytePos, this.bytePos + count), targetOffset);
    this.bytePos += count;
  }

  readUint16LE(): number {
    if (this.bytePos + 2 > this.input.length) {
      throw new ImageDecodeError('Unexpected end of zlib stored block header.');
    }
    const value = this.input[this.bytePos]! | (this.input[this.bytePos + 1]! << 8);
    this.bytePos += 2;
    return value;
  }

  readUint32BE(): number {
    if (this.bytePos + 4 > this.input.length) {
      throw new ImageDecodeError('Unexpected end of zlib checksum.');
    }
    const value =
      ((this.input[this.bytePos]! << 24) |
        (this.input[this.bytePos + 1]! << 16) |
        (this.input[this.bytePos + 2]! << 8) |
        this.input[this.bytePos + 3]!) >>>
      0;
    this.bytePos += 4;
    return value;
  }

  decodeSymbol(table: HuffmanTable): number {
    let code = 0;
    for (let len = 1; len <= MAX_BITS; len++) {
      code = (code << 1) | this.readBits(1);
      const count = table.counts[len]!;
      const offset = code - table.firstCode[len]!;
      if (offset >= 0 && offset < count) {
        return table.symbols[table.firstSymbol[len]! + offset]!;
      }
    }
    throw new ImageDecodeError('Invalid Huffman code in zlib stream.');
  }
}

function buildHuffmanTable(lengths: readonly number[]): HuffmanTable {
  const counts = new Int32Array(MAX_BITS + 1);
  for (let i = 0; i < lengths.length; i++) {
    const len = lengths[i]!;
    if (len < 0 || len > MAX_BITS) {
      throw new ImageDecodeError(`Invalid Huffman code length: ${len}.`);
    }
    if (len > 0) counts[len] = counts[len]! + 1;
  }

  const firstCode = new Int32Array(MAX_BITS + 1);
  const firstSymbol = new Int32Array(MAX_BITS + 1);
  let code = 0;
  let symIndex = 0;
  let left = 1;
  for (let len = 1; len <= MAX_BITS; len++) {
    left <<= 1;
    const count = counts[len]!;
    left -= count;
    if (left < 0) {
      throw new ImageDecodeError('Over-subscribed Huffman tree in zlib stream.');
    }
    firstCode[len] = code;
    firstSymbol[len] = symIndex;
    code = (code + count) << 1;
    symIndex += count;
  }

  const symbols = new Int32Array(symIndex);
  const offsets = new Int32Array(firstSymbol);
  for (let sym = 0; sym < lengths.length; sym++) {
    const len = lengths[sym]!;
    if (len > 0) {
      const idx = offsets[len]!;
      symbols[idx] = sym;
      offsets[len] = idx + 1;
    }
  }

  return { counts, firstCode, firstSymbol, symbols };
}

const FIXED_LIT_LEN_TABLE = buildHuffmanTable([
  ...new Array<number>(144).fill(8),
  ...new Array<number>(112).fill(9),
  ...new Array<number>(24).fill(7),
  ...new Array<number>(8).fill(8),
]);

const FIXED_DIST_TABLE = buildHuffmanTable(new Array<number>(32).fill(5));

function decodeDynamicTables(reader: BitReader): {
  litLen: HuffmanTable;
  dist: HuffmanTable;
} {
  const hlit = reader.readBits(5) + 257;
  const hdist = reader.readBits(5) + 1;
  const hclen = reader.readBits(4) + 4;
  if (hlit > 286 || hdist > 32) {
    throw new ImageDecodeError('Invalid dynamic Huffman header in zlib stream.');
  }

  const codeLengths = new Array<number>(19).fill(0);
  for (let i = 0; i < hclen; i++) {
    codeLengths[CODE_LENGTH_ORDER[i]!] = reader.readBits(3);
  }
  const codeLenTable = buildHuffmanTable(codeLengths);

  const total = hlit + hdist;
  const lengths = new Array<number>(total);
  let index = 0;
  while (index < total) {
    const sym = reader.decodeSymbol(codeLenTable);
    if (sym < 16) {
      lengths[index++] = sym;
    } else if (sym === 16) {
      if (index === 0) {
        throw new ImageDecodeError('Invalid repeat code in dynamic Huffman tree.');
      }
      const repeat = reader.readBits(2) + 3;
      const prev = lengths[index - 1]!;
      if (index + repeat > total) {
        throw new ImageDecodeError('Dynamic Huffman repeat exceeds symbol count.');
      }
      for (let r = 0; r < repeat; r++) lengths[index++] = prev;
    } else if (sym === 17) {
      const repeat = reader.readBits(3) + 3;
      if (index + repeat > total) {
        throw new ImageDecodeError('Dynamic Huffman zero-repeat exceeds symbol count.');
      }
      for (let r = 0; r < repeat; r++) lengths[index++] = 0;
    } else if (sym === 18) {
      const repeat = reader.readBits(7) + 11;
      if (index + repeat > total) {
        throw new ImageDecodeError('Dynamic Huffman zero-repeat exceeds symbol count.');
      }
      for (let r = 0; r < repeat; r++) lengths[index++] = 0;
    } else {
      throw new ImageDecodeError(`Invalid code length symbol: ${sym}.`);
    }
  }

  return {
    litLen: buildHuffmanTable(lengths.slice(0, hlit)),
    dist: buildHuffmanTable(lengths.slice(hlit)),
  };
}

function adler32(bytes: Uint8Array): number {
  let s1 = 1;
  let s2 = 0;
  const MOD = 65521;
  for (let i = 0; i < bytes.length; i++) {
    s1 = (s1 + bytes[i]!) % MOD;
    s2 = (s2 + s1) % MOD;
  }
  return ((s2 << 16) | s1) >>> 0;
}

/**
 * Inflate a zlib-wrapped DEFLATE stream (RFC 1950 / RFC 1951) supporting
 * stored, fixed Huffman and dynamic Huffman blocks.
 *
 * @param input - Compressed zlib bytes.
 * @param expectedLength - Exact uncompressed byte length required.
 * @returns The inflated byte buffer of length `expectedLength`.
 * @throws {ImageDecodeError} On malformed headers, truncated input, invalid
 *   distances, checksum mismatch, or output length mismatch.
 */
export function inflateZlib(input: Uint8Array, expectedLength: number): Uint8Array {
  if (!Number.isSafeInteger(expectedLength) || expectedLength < 0) {
    throw new ImageDecodeError(`Invalid expected inflated length: ${expectedLength}.`);
  }
  if (input.length < 6) {
    throw new ImageDecodeError('Truncated zlib stream.');
  }
  const cmf = input[0]!;
  const flg = input[1]!;
  if ((cmf & 0x0f) !== 8 || (cmf >> 4) > 7 || ((cmf << 8) | flg) % 31 !== 0) {
    throw new ImageDecodeError('Invalid zlib header.');
  }
  if ((flg & 0x20) !== 0) {
    throw new ImageDecodeError('Preset zlib dictionaries are not supported.');
  }

  const output = new Uint8Array(expectedLength);
  let outPos = 0;
  const reader = new BitReader(input, 2);

  let isFinal = 0;
  while (isFinal === 0) {
    isFinal = reader.readBits(1);
    const blockType = reader.readBits(2);

    if (blockType === 0) {
      reader.alignToByte();
      const len = reader.readUint16LE();
      const nlen = reader.readUint16LE();
      if ((len ^ nlen) !== 0xffff) {
        throw new ImageDecodeError('Invalid stored block length in zlib stream.');
      }
      if (outPos + len > expectedLength) {
        throw new ImageDecodeError('Inflated zlib stream exceeds expected length.');
      }
      reader.readBytes(len, output, outPos);
      outPos += len;
    } else if (blockType === 1 || blockType === 2) {
      const tables =
        blockType === 1
          ? { litLen: FIXED_LIT_LEN_TABLE, dist: FIXED_DIST_TABLE }
          : decodeDynamicTables(reader);

      for (;;) {
        const symbol = reader.decodeSymbol(tables.litLen);
        if (symbol < 256) {
          if (outPos >= expectedLength) {
            throw new ImageDecodeError('Inflated zlib stream exceeds expected length.');
          }
          output[outPos++] = symbol;
        } else if (symbol === 256) {
          break;
        } else {
          const lenIdx = symbol - 257;
          if (lenIdx >= LENGTH_BASE.length) {
            throw new ImageDecodeError(`Invalid length symbol in zlib stream: ${symbol}.`);
          }
          const length = LENGTH_BASE[lenIdx]! + reader.readBits(LENGTH_EXTRA[lenIdx]!);
          const distSym = reader.decodeSymbol(tables.dist);
          if (distSym >= DIST_BASE.length) {
            throw new ImageDecodeError(`Invalid distance symbol in zlib stream: ${distSym}.`);
          }
          const distance = DIST_BASE[distSym]! + reader.readBits(DIST_EXTRA[distSym]!);
          if (distance <= 0 || distance > outPos) {
            throw new ImageDecodeError(`Invalid back-reference distance: ${distance}.`);
          }
          if (outPos + length > expectedLength) {
            throw new ImageDecodeError('Inflated zlib stream exceeds expected length.');
          }
          for (let i = 0; i < length; i++) {
            output[outPos] = output[outPos - distance]!;
            outPos++;
          }
        }
      }
    } else {
      throw new ImageDecodeError('Reserved DEFLATE block type is not supported.');
    }
  }

  if (outPos !== expectedLength) {
    throw new ImageDecodeError(
      `Inflated zlib length mismatch: expected ${expectedLength}, got ${outPos}.`,
    );
  }

  reader.alignToByte();
  const expectedChecksum = reader.readUint32BE();
  const actualChecksum = adler32(output);
  if (actualChecksum !== expectedChecksum) {
    throw new ImageDecodeError('Invalid zlib Adler-32 checksum.');
  }

  return output;
}
