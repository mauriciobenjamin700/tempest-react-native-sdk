import { validateWithSchema, type SchemaLike } from '../utils/schema-like';

/**
 * Validates a response payload against a schema and returns the parsed data,
 * throwing on contract drift. In development (`__DEV__`) the error lists every
 * issue and the raw payload; in production it is a short pt-BR sentence.
 *
 * Divergence: the schema is any `SchemaLike` (Standard Schema or
 * `safeParse`), so zod schemas work without zod being a dependency of the SDK.
 *
 * @param schema - The expected shape.
 * @param raw - The decoded payload.
 * @param context - Name of the endpoint, for the message.
 * @returns The parsed data.
 */
export function parseResponse<T>(schema: SchemaLike<T>, raw: unknown, context: string): T {
  const result = validateWithSchema(schema, raw);
  if (result.ok) return result.data;
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    const issues = result.issues.map((issue) => `  - ${issue.path}: ${issue.message}`).join('\n');
    throw new Error(
      `[parseResponse] Contract drift on ${context}:\n${issues}\n\nRaw payload: ${JSON.stringify(raw, null, 2)}`
    );
  }
  throw new Error(`Resposta inválida do servidor (${context}).`);
}
