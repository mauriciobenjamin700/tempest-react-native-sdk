/**
 * Compares two dot-separated version strings (`semver`-like).
 *
 * Strips a leading `v`/`V`, ignores pre-release/build suffixes (`-beta.1`,
 * `+build.3`), and treats missing trailing segments as `0` so `"1.2"` equals
 * `"1.2.0"`.
 *
 * @param current Installed or running version.
 * @param minimum Required minimum version.
 * @returns `-1` if `current < minimum`, `0` if equal, `1` if `current > minimum`.
 */
export function compareVersions(current: string, minimum: string): -1 | 0 | 1 {
  const left = parseVersion(current);
  const right = parseVersion(minimum);
  const length = Math.max(left.length, right.length);

  for (let i = 0; i < length; i += 1) {
    const a = left[i] ?? 0;
    const b = right[i] ?? 0;
    if (a < b) return -1;
    if (a > b) return 1;
  }
  return 0;
}

function parseVersion(raw: string): number[] {
  const core = raw.trim().replace(/^v/i, '').split(/[-+]/)[0] ?? '';
  if (!core) return [0];
  return core.split('.').map((part) => {
    const parsed = Number.parseInt(part, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  });
}
