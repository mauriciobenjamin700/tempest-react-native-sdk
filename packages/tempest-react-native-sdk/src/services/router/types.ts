/**
 * What a route guard can answer: `true` renders, `false` redirects and
 * `"pending"` holds the decision (renders the fallback) while a permission is
 * still resolving, so nobody is redirected or shown a screen by mistake.
 * Same type as `tempest-react-sdk`.
 */
export type RouteGuardResult = boolean | 'pending';
