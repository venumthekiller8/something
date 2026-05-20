import { createHashRouter } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { Home } from '@/pages/Home';
import { TierPage } from '@/pages/TierPage';
import { LessonPage } from '@/pages/LessonPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { AboutPage } from '@/pages/AboutPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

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
      { path: 'lesson/:lessonId', element: <LessonPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'about', element: <AboutPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
