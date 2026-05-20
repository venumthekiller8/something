import { Suspense, lazy } from 'react';
import { createHashRouter } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { Home } from '@/pages/Home';
import { TierPage } from '@/pages/TierPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

// Route-level code splitting. The lesson, profile, and about routes pull
// in `react-markdown`, `remark-gfm`, and Prism (with four language
// grammars), so deferring them out of the entry chunk dramatically
// shrinks the cost of the first paint. Home and TierPage stay eagerly
// imported because they are the most likely first-paint targets.
//
// Eager pages (Home, TierPage) and link components (LessonCard) warm
// the dynamic-import cache by calling the matching `prefetch*` helper
// from `@/lib/route-prefetch`. Once the import promise resolves,
// React.lazy uses the cached module and the Suspense fallback never
// renders, closing the "loading…" flash that would otherwise show on
// the first navigation away from Home/Tier.
const LessonPage = lazy(() =>
  import('@/pages/LessonPage').then((m) => ({ default: m.LessonPage })),
);
const ProfilePage = lazy(() =>
  import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const AboutPage = lazy(() =>
  import('@/pages/AboutPage').then((m) => ({ default: m.AboutPage })),
);

function PageFallback() {
  return (
    <div className="panel p-6 max-w-xl mx-auto text-center text-terminal-dim text-sm">
      loading…
    </div>
  );
}

function lazyRoute(node: React.ReactNode): React.ReactElement {
  return <Suspense fallback={<PageFallback />}>{node}</Suspense>;
}

/**
 * HashRouter is intentional. The site is a static export with no server
 * able to rewrite arbitrary deep links to index.html. Hash-based routing
 * keeps deep links working under file://, GitHub Pages subpaths, S3
 * static buckets, etc., with zero server config.
 */
export const router = createHashRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'tier/:tierId', element: <TierPage /> },
      { path: 'lesson/:lessonId', element: lazyRoute(<LessonPage />) },
      { path: 'profile', element: lazyRoute(<ProfilePage />) },
      { path: 'about', element: lazyRoute(<AboutPage />) },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
