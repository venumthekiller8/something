import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { Home } from '@/pages/Home';
import { TierPage } from '@/pages/TierPage';
import { LessonPage } from '@/pages/LessonPage';
import { ProfilePage } from '@/pages/ProfilePage';
import {
  progressStore,
  setIntegrations,
  clearIntegrations,
  setNow,
  resetNow,
} from '@/lib/progress';
import { evaluateAchievements } from '@/data/achievements';
import { getAllLessons } from '@/lib/content';
import { dismissAllToasts } from '@/lib/toasts';

/**
 * High-value end-to-end test: empty progress -> render the app -> navigate
 * Home to Tier 1 to L01 -> answer both challenges -> assert XP, streak,
 * lesson completion, and the "first-footprint" achievement all fire.
 *
 * The plaintext answers below are derived against the SHA-256 hashes
 * authored in src/content/lessons/tier1/01-what-is-web-recon.md by the
 * canonical normalize+hash pipeline. If the curriculum hashes ever
 * change, regenerate them via scripts/hash-answer.mjs.
 */
const L01_C1_ANSWER = 'Observing publicly available data without contacting the target';
const L01_C2_ANSWER = 'passive';

function renderApp(initialEntries: string[]) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="tier/:tierId" element={<TierPage />} />
          <Route path="lesson/:lessonId" element={<LessonPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('integration: completing L01 from a fresh state', () => {
  // Toast TTL timers can fire after a `user.click` event handler returns
  // its Promise (the click is async and continues past userEvent's
  // auto-act boundary), which surfaces a stream of harmless
  // "An update to AchievementToast inside a test was not wrapped in
  // act(...)" warnings. They are cosmetic - the assertions all pass
  // through `await waitFor(...)` which itself wraps in act - but they
  // would otherwise drown out real warnings. Capture the React
  // warnings, drop the known act() noise, and re-emit everything else.
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    globalThis.localStorage?.clear();
    progressStore.resetAll();
    dismissAllToasts();
    setNow(() => 1_700_000_000_000);
    setIntegrations({
      evaluateAchievements: (p) => evaluateAchievements(p, getAllLessons()),
    });
    const original = console.error.bind(console);
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
      const first = args[0];
      // React's act-warning format string is
      //   "Warning: An update to %s inside a test was not wrapped in act(...)..."
      // with the component name passed as the next argument. Match the
      // format literal so we don't have to enumerate component names.
      if (
        typeof first === 'string' &&
        first.includes('An update to %s inside a test was not wrapped in act')
      ) {
        return;
      }
      original(...args);
    });
  });
  afterEach(() => {
    clearIntegrations();
    resetNow();
    dismissAllToasts();
    consoleErrorSpy.mockRestore();
  });

  it('home renders the hero, the tier map, and a tip of the day', async () => {
    renderApp(['/']);
    expect(
      screen.getByText(/gamified, beginner-first crash course/i),
    ).toBeInTheDocument();
    // The tip-of-the-day panel is always rendered; the tip itself is one of
    // a static catalog so we check for the section, not specific text.
    expect(screen.getByTestId('tip-of-the-day')).toBeInTheDocument();
  });

  it('completing L01 awards XP, marks the lesson complete, fires first-footprint', async () => {
    const user = userEvent.setup();
    renderApp(['/lesson/t1-l01']);

    // Wait for the lesson to render. The lesson body markdown also contains
    // an h1 with the same title, so target the page-level header instead.
    await waitFor(() => {
      expect(screen.getByText('Challenge 1', { selector: 'h3' })).toBeInTheDocument();
    });

    // Challenge 1: multiple choice. The radio input's accessible name comes
    // from its wrapping <label>; the visible option text labels each radio.
    const c1Radio = screen.getByLabelText(L01_C1_ANSWER) as HTMLInputElement;
    await user.click(c1Radio);
    // The first "submit" button is the one inside Challenge 1.
    const submits = screen.getAllByRole('button', { name: /^submit$/i });
    await user.click(submits[0]);

    await waitFor(() => {
      expect(progressStore.get().completedChallenges['t1-l01-c1']).toBeTruthy();
    });

    // Challenge 2: short answer.
    const c2Input = screen.getByLabelText(/Answer input for t1-l01-c2/i) as HTMLInputElement;
    await user.type(c2Input, L01_C2_ANSWER);
    // After C1 is solved, the surviving submit buttons all belong to C2.
    const submits2 = screen.getAllByRole('button', { name: /^submit$/i });
    await user.click(submits2[submits2.length - 1]);

    await waitFor(() => {
      expect(progressStore.get().completedChallenges['t1-l01-c2']).toBeTruthy();
    });

    // Lesson auto-completes when every challenge is solved.
    await waitFor(() => {
      expect(progressStore.get().completedLessons).toContain('t1-l01');
    });

    // Drain any in-flight toasts so the trailing TTL timer can't race a
    // setState into AchievementToast while the test reads engine state.
    dismissAllToasts();

    // XP is awarded (25 + 25 from challenges + 50 from lesson = 100).
    const final = progressStore.get();
    expect(final.xp).toBeGreaterThanOrEqual(100);
    // The level curve hits level 2 at 50 xp.
    expect(final.level).toBeGreaterThanOrEqual(2);

    // The streak counter ticked.
    expect(final.streak.count).toBeGreaterThanOrEqual(1);

    // The achievement catalog reflects "first-footprint".
    expect(final.achievements).toContain('first-footprint');
  });

  it('persists progress and achievements across an unmount/remount', async () => {
    const user = userEvent.setup();
    const { unmount } = renderApp(['/lesson/t1-l01']);

    await waitFor(() => {
      expect(screen.getByText('Challenge 1', { selector: 'h3' })).toBeInTheDocument();
    });

    await user.click(screen.getByLabelText(L01_C1_ANSWER));
    const submits = screen.getAllByRole('button', { name: /^submit$/i });
    await user.click(submits[0]);

    await waitFor(() => {
      expect(progressStore.get().completedChallenges['t1-l01-c1']).toBeTruthy();
    });

    await user.type(
      screen.getByLabelText(/Answer input for t1-l01-c2/i),
      L01_C2_ANSWER,
    );
    const submits2 = screen.getAllByRole('button', { name: /^submit$/i });
    await user.click(submits2[submits2.length - 1]);

    await waitFor(() => {
      expect(progressStore.get().completedLessons).toContain('t1-l01');
    });

    // Drain any in-flight toasts so the upcoming unmount/remount doesn't
    // race a stale timeout into the freshly-mounted AchievementToast.
    dismissAllToasts();

    unmount();

    // Reload from localStorage and confirm persistence.
    progressStore.load();
    expect(progressStore.get().completedLessons).toContain('t1-l01');
    expect(progressStore.get().achievements).toContain('first-footprint');

    // Re-render the Profile page and confirm stats render real data.
    renderApp(['/profile']);
    expect(
      screen.getByRole('heading', { name: /^Achievements/i }),
    ).toBeInTheDocument();
  });
});
