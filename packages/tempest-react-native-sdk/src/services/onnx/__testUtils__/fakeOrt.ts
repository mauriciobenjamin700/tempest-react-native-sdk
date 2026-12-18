import type { OrtTensor, OrtValueMetadata } from '../types';

/** A tensor that only stores what it was built with. */
export class FakeTensor implements OrtTensor {
  constructor(
    public readonly type: string,
    public readonly data: unknown,
    public readonly dims: readonly number[] = [],
  ) {}
}

/** What the next `InferenceSession.create` returns. */
export interface FakeSessionSpec {
  readonly inputNames: readonly string[];
  readonly outputNames: readonly string[];
  readonly inputMetadata?: readonly OrtValueMetadata[];
  readonly outputMetadata?: readonly OrtValueMetadata[];
  readonly run: (feeds: Record<string, OrtTensor>) => Record<string, OrtTensor>;
  readonly createError?: Error;
}

/** One recorded `create` call. */
export interface FakeCreateCall {
  readonly model: string | Uint8Array;
  readonly options: Record<string, unknown> | undefined;
}

/**
 * Stand-in for the `onnxruntime-react-native` module namespace.
 *
 * Tests install it with
 * `jest.mock('onnxruntime-react-native', () => require('<path>/fakeOrt').fakeOrt)`
 * and configure the next session with {@link fakeOrt.setSession}.
 */
export const fakeOrt = {
  spec: null as FakeSessionSpec | null,
  creates: [] as FakeCreateCall[],
  runs: [] as Record<string, OrtTensor>[],
  released: 0,
  setSession(spec: FakeSessionSpec): void {
    this.spec = spec;
  },
  reset(): void {
    this.spec = null;
    this.creates = [];
    this.runs = [];
    this.released = 0;
  },
  Tensor: FakeTensor,
  InferenceSession: {
    async create(model: string | Uint8Array, options?: Record<string, unknown>) {
      fakeOrt.creates.push({ model, options });
      const spec = fakeOrt.spec;
      if (spec === null) throw new Error('fakeOrt: no session configured');
      if (spec.createError !== undefined) throw spec.createError;
      return {
        inputNames: spec.inputNames,
        outputNames: spec.outputNames,
        inputMetadata: spec.inputMetadata,
        outputMetadata: spec.outputMetadata,
        async run(feeds: Record<string, OrtTensor>) {
          fakeOrt.runs.push(feeds);
          return spec.run(feeds);
        },
        async release() {
          fakeOrt.released += 1;
        },
      };
    },
  },
};

/**
 * Encode a protobuf varint.
 *
 * @param value Non-negative integer.
 * @returns The bytes.
 */
function varint(value: number): number[] {
  const out: number[] = [];
  let rest = value;
  while (rest >= 0x80) {
    out.push((rest & 0x7f) | 0x80);
    rest = Math.floor(rest / 128);
  }
  out.push(rest);
  return out;
}

/**
 * Encode a length-delimited field.
 *
 * @param field Field number.
 * @param payload Field bytes.
 * @returns The tag, length and payload.
 */
function lengthDelimited(field: number, payload: number[]): number[] {
  return [...varint((field << 3) | 2), ...varint(payload.length), ...payload];
}

/**
 * Build the bytes of a minimal ModelProto carrying only `metadata_props`.
 *
 * @param metadata Key/value pairs.
 * @returns Model bytes that the metadata reader can walk.
 */
export function modelBytesWithMetadata(metadata: Record<string, string>): Uint8Array {
  const encoder = new TextEncoder();
  const bytes: number[] = [...varint((1 << 3) | 0), ...varint(8)];
  for (const [key, value] of Object.entries(metadata)) {
    const entry = [
      ...lengthDelimited(1, [...encoder.encode(key)]),
      ...lengthDelimited(2, [...encoder.encode(value)]),
    ];
    bytes.push(...lengthDelimited(14, entry));
  }
  return Uint8Array.from(bytes);
}
