import type { ReactNode } from 'react';

export interface AuthGuardProps {
  /** Whether the current user is authenticated. */
  isAuthenticated: boolean;
  /** Element to render when authenticated. */
  children: ReactNode;
  /** Element to render when not authenticated. Use this to redirect (e.g. Expo Router's `<Redirect href="/login" />`). */
  fallback: ReactNode;
}

/**
 * Router-agnostic auth gate. The caller decides what to render in either
 * branch — with Expo Router, typically `<Slot />` (or a `<Stack />`) in a
 * protected `_layout.tsx` and `<Redirect />` for the redirect. Pair with
 * {@link createAuthStore} or any custom auth source.
 *
 * @example
 * import { Redirect, Slot } from "expo-router";
 *
 * export default function ProtectedLayout() {
 *     const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
 *     return (
 *         <AuthGuard isAuthenticated={isAuthenticated} fallback={<Redirect href="/login" />}>
 *             <Slot />
 *         </AuthGuard>
 *     );
 * }
 */
export function AuthGuard({ isAuthenticated, children, fallback }: AuthGuardProps) {
  return <>{isAuthenticated ? children : fallback}</>;
}
