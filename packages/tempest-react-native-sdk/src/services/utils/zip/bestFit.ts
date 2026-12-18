/**
 * Characters that Windows best-fit conversion turns into a path separator, a
 * dot or a colon, and that NFKC leaves alone. Each value lists every path
 * character the code point becomes (`.`, `/`, `\`, `:`), so `createZip` checks
 * a name once per alternative. An extractor that converts entry names with
 * best-fit writes `..∕evil.sh` as `../evil.sh`.
 *
 * Ported from tempest-react-sdk's `BEST_FIT_PATH_LOOK_ALIKES` (itself generated
 * from Microsoft's `WindowsBestFit` and OEM `C_<cp>.NLS` tables).
 */
export const BEST_FIT_PATH_LOOK_ALIKES: Readonly<Record<string, string>> = {
  '¥': '\\',
  '´': '/',
  'Š': '\\',
  'ˊ': '/',
  '́': '/',
  '։': ':',
  '…': '.:',
  '⁄': '/',
  '₩': '\\',
  '∕': '/',
  '∖': '/\\',
  '∶': ':',
};
