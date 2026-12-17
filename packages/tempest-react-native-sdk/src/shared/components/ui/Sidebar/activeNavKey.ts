/**
 * Reduces a path or a key to the form two of them are compared in. Ported
 * from tempest-react-sdk's `active-nav-key`.
 *
 * The query string and the hash are dropped, because `/users?tab=2` is still
 * the `/users` screen, and trailing slashes are dropped, because `/users/` and
 * `/users` are the same route. The root keeps its single slash: stripping it
 * would leave an empty string, which is the "nothing matched" answer.
 *
 * @param path - A pathname, an `href`, or a key used as a URL.
 * @returns The comparable form of `path`.
 */
function normalizePath(path: string): string {
  const cut = path.search(/[?#]/);
  const bare = cut === -1 ? path : path.slice(0, cut);
  const trimmed = bare.replace(/\/+$/, '');
  return trimmed === '' && bare.startsWith('/') ? '/' : trimmed;
}

/**
 * Whether `candidate` names the screen at `pathname` or one of its ancestors,
 * on segment boundaries: `/users` covers `/users/3` but not `/users-admin`.
 * The root `/` covers only itself, so "Home" is not lit on every screen.
 *
 * @param pathname - The normalized current path.
 * @param candidate - The normalized key or `href`.
 * @returns `true` when the candidate covers the path.
 */
function covers(pathname: string, candidate: string): boolean {
  if (candidate === '/') {
    return pathname === '/';
  }
  return pathname === candidate || pathname.startsWith(`${candidate}/`);
}

/**
 * Index of the candidate that owns `pathname`: the longest one covering it,
 * so `/dashboard` does not stay lit on `/dashboard/tips/42`. On a tie the
 * first one wins.
 *
 * @param pathname - The current route.
 * @param candidates - One string per navigable entry, in menu order.
 * @returns The winning index, or `-1` when nothing covers the path.
 */
export function activeNavIndex(pathname: string, candidates: readonly string[]): number {
  const path = normalizePath(pathname);
  let winner = -1;
  let winnerLength = -1;
  candidates.forEach((raw, index) => {
    const candidate = normalizePath(raw);
    if (candidate !== '' && covers(path, candidate) && candidate.length > winnerLength) {
      winner = index;
      winnerLength = candidate.length;
    }
  });
  return winner;
}

/**
 * Resolves which navigation key is active for the current route: the longest
 * key covering the path on a segment boundary. Same rules as the web SDK:
 * query string and hash ignored, trailing slash irrelevant, `/` active only
 * on `/`, case-sensitive, and `""` (never `undefined`) when nothing matches,
 * so the result can go straight into a `value` prop.
 *
 * Router-agnostic on purpose: it takes a string, so it works with Expo
 * Router's `usePathname()` or any other navigator, for `Sidebar`,
 * `NavigationRail` or `AppTabs`.
 *
 * @param pathname - The current route, e.g. `usePathname()`.
 * @param keys - The navigation keys, each one a URL path.
 * @returns The active key exactly as given, or `""` when none covers the route.
 *
 * @example
 * activeNavKey('/dashboard/tips/42', ['/dashboard', '/dashboard/tips']); // '/dashboard/tips'
 */
export function activeNavKey(pathname: string, keys: readonly string[]): string {
  return keys[activeNavIndex(pathname, keys)] ?? '';
}
