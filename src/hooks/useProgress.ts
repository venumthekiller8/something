import { useEffect, useState } from 'react';
import { progressStore, type Progress } from '@/lib/progress';

/**
 * Subscribe to the progress store and return reactive state. The store
 * is a global singleton so any component (or hook) calling this stays
 * in sync without prop-drilling.
 */
export function useProgress(): Progress {
  const [snap, setSnap] = useState<Progress>(() => progressStore.get());
  useEffect(() => {
    setSnap(progressStore.get());
    return progressStore.subscribe(setSnap);
  }, []);
  return snap;
}

export const progressActions = {
  markChallengeComplete: progressStore.markChallengeComplete.bind(progressStore),
  markLessonComplete: progressStore.markLessonComplete.bind(progressStore),
  addXp: progressStore.addXp.bind(progressStore),
  spendXp: progressStore.spendXp.bind(progressStore),
  unlockAchievement: progressStore.unlockAchievement.bind(progressStore),
  updateSettings: progressStore.updateSettings.bind(progressStore),
  resetAll: progressStore.resetAll.bind(progressStore),
};
