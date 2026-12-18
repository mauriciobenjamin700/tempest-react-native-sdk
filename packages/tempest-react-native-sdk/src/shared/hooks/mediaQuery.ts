/** Environment a native media query is evaluated against. Internal. */
export interface MediaEnvironment {
  width: number;
  height: number;
  colorScheme: 'light' | 'dark' | null | undefined;
  reducedMotion: boolean;
}

const FEATURE = /^\(\s*([a-z-]+)\s*(?::\s*([^)]+?))?\s*\)$/;

function px(value: string): number {
  return Number.parseFloat(value);
}

function matchFeature(feature: string, value: string | undefined, env: MediaEnvironment): boolean {
  switch (feature) {
    case 'min-width':
      return value !== undefined && env.width >= px(value);
    case 'max-width':
      return value !== undefined && env.width <= px(value);
    case 'min-height':
      return value !== undefined && env.height >= px(value);
    case 'max-height':
      return value !== undefined && env.height <= px(value);
    case 'orientation':
      return value === (env.width > env.height ? 'landscape' : 'portrait');
    case 'prefers-color-scheme':
      return value === (env.colorScheme ?? 'light');
    case 'prefers-reduced-motion':
      return value === undefined || value === 'reduce' ? env.reducedMotion : !env.reducedMotion;
    default:
      return false;
  }
}

function matchClause(clause: string, env: MediaEnvironment): boolean {
  let text = clause.trim().toLowerCase();
  const negate = text.startsWith('not ');
  if (negate) text = text.slice(4);
  const parts = text.split(/\s+and\s+/).filter((part) => part !== 'all' && part !== 'screen');
  const result =
    parts.length > 0 &&
    parts.every((part) => {
      const match = FEATURE.exec(part.trim());
      return match ? matchFeature(match[1], match[2]?.trim(), env) : false;
    });
  return negate ? !result : result;
}

/**
 * Evaluates the subset of CSS media queries that has a native meaning:
 * `min/max-width`, `min/max-height` (dp), `orientation`,
 * `prefers-color-scheme`, `prefers-reduced-motion`, joined with `and`,
 * comma-separated alternatives, an optional `screen`/`all` media type and a
 * leading `not`. Anything else does not match. Internal.
 *
 * @param query A CSS media query.
 * @param env Current window and accessibility state.
 * @returns Whether the query matches.
 */
export function matchNativeMediaQuery(query: string, env: MediaEnvironment): boolean {
  return query.split(',').some((clause) => matchClause(clause, env));
}
