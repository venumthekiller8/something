/**
 * Route-level prefetch helpers.
 *
 * The router (`src/router.tsx`) wraps `LessonPage`, `ProfilePage`, and
 * `AboutPage` in `React.lazy(...)` to keep them out of the entry chunk.
 * That introduces a "loading…" Suspense flash on the first navigation
 * away from the eager pages (Home, TierPage). To close that flash, the
 * eager pages call the matching `prefetch*` helper on mount, and link
 * components call them on hover/focus, which warms the dynamic-import
 * cache before the navigation happens.
 *
 * These helpers MUST live in their own module - co-locating them with
 * the router would create a circular import: `router.tsx` imports
 * `Home` and `TierPage` eagerly, both of which need to import the
 * prefetchers. Hosting the prefetchers here breaks the cycle.
 *
 * The dynamic-import factory functions are intentionally identical to
 * the ones the lazy-route definitions in `router.tsx` invoke - Vite
 * dedupes by module path, so calling either site loads the same
 * chunk and React.lazy reuses the cached module on next render.
 */

/** Best-effort warm of the LessonPage chunk. Idempotent and safe to call repeatedly. */
export function prefetchLessonPage(): void {
  void import('@/pages/LessonPage').catch(() => {});
}

/** Best-effort warm of the ProfilePage chunk. */
export function prefetchProfilePage(): void {
  void import('@/pages/ProfilePage').catch(() => {});
}

/** Best-effort warm of the AboutPage chunk. */
export function prefetchAboutPage(): void {
  void import('@/pages/AboutPage').catch(() => {});
}
