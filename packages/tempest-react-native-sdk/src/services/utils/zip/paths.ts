import { BEST_FIT_PATH_LOOK_ALIKES } from './bestFit';

const DRIVE_PREFIX = /^[A-Za-z]:/;
const DOTS_AND_SPACES_SEGMENT = /^[. ]+$/;
const FOLDED_DRIVE_PREFIX = /^(?:[A-Za-z]|\P{ASCII}):/u;
const COMBINING_MARK = /\p{M}/gu;
const FOLD_VARIANTS = Math.max(1, ...Object.values(BEST_FIT_PATH_LOOK_ALIKES).map((chars) => chars.length)) + 1;

/**
 * Folds a name the way an extractor might: best-fit look-alikes for one code
 * page family (`variant`), NFKC, combining marks dropped, `\` read as `/`.
 *
 * @param path - Entry name.
 * @param variant - Which alternative of a multi-valued look-alike to use.
 * @returns The folded name.
 */
function foldedPath(path: string, variant: number): string {
  const bestFit = (text: string): string =>
    Array.from(text, (char) => BEST_FIT_PATH_LOOK_ALIKES[char]?.[variant] ?? char).join('');
  return bestFit(bestFit(path).normalize('NFKC')).replace(COMBINING_MARK, '').replace(/\\/g, '/');
}

/**
 * Why a folded name is unsafe, if it is.
 *
 * @param folded - Output of {@link foldedPath}.
 * @returns The reason, or `null`.
 */
function unsafeFoldReason(folded: string): string | null {
  if (folded.startsWith('/')) return 'folds to an absolute path (Unicode look-alike)';
  if (FOLDED_DRIVE_PREFIX.test(folded)) return 'folds to a drive letter (Unicode look-alike)';
  const segments = folded.split('/');
  if (segments.includes('..')) return 'folds to a .. segment (Unicode look-alike)';
  if (segments.some((segment) => segment !== '.' && DOTS_AND_SPACES_SEGMENT.test(segment))) {
    return 'has a segment made only of dots and spaces';
  }
  return null;
}

/**
 * Why an archive entry name would let a naive extractor write outside its
 * target folder (zip-slip), written in ASCII or with a Unicode look-alike.
 * Ported from tempest-react-sdk's `createZip` path check.
 *
 * @param path - Entry name.
 * @returns The reason, or `null` when the name is safe.
 */
export function unsafeZipPathReason(path: string): string | null {
  if (path.includes('\u0000')) return 'contains NUL';
  if (path.includes('\\')) return 'uses a backslash; separate folders with /';
  if (path.startsWith('/')) return 'is absolute';
  if (DRIVE_PREFIX.test(path)) return 'starts with a drive letter';
  if (path.split('/').includes('..')) return 'has a .. segment';
  for (let variant = 0; variant < FOLD_VARIANTS; variant += 1) {
    const reason = unsafeFoldReason(foldedPath(path, variant));
    if (reason !== null) return reason;
  }
  return null;
}
