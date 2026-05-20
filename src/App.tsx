import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from './router';
import { setIntegrations, progressStore } from '@/lib/progress';
import { evaluateAchievements, getAchievement } from '@/data/achievements';
import { getAllLessons } from '@/lib/content';
import { pushToast } from '@/lib/toasts';

/**
 * Wire engine-level hooks once at module load:
 *   - the progress store re-evaluates achievements after every mutation
 *     and emits an "achievement unlocked" toast for each new id;
 *   - the store fires a "Level N reached" toast when XP advances.
 *
 * Runs at module-import time so it is in place before any component
 * mounts. Safe to run during tests (idempotent) - tests that don't
 * want it can call `clearIntegrations()`.
 */
setIntegrations({
  evaluateAchievements: (p) => evaluateAchievements(p, getAllLessons()),
  onAchievementUnlocked: (id) => {
    const a = getAchievement(id);
    if (!a) return;
    pushToast({
      title: `Achievement: ${a.title}`,
      body: a.description,
      variant: 'achievement',
      ttl: 5000,
    });
  },
  onLevelUp: (level) => {
    pushToast({
      title: `Level ${level} reached`,
      body: 'New tier of recon mastery unlocked.',
      variant: 'level',
      ttl: 4500,
    });
  },
});

// Force the store to load from localStorage at app boot. This guarantees
// any persisted achievements and settings are available before the first
// render.
progressStore.load();

export default function App() {
  // Re-run integrations setup if HMR reloads this file in dev. No-op in prod.
  useEffect(() => {
    progressStore.load();
  }, []);
  return <RouterProvider router={router} />;
}
