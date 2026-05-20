import { useRef, useState } from 'react';
import { useProgress, progressActions } from '@/hooks/useProgress';
import { useTier } from '@/hooks/useTier';
import { ProgressBar } from '@/components/ProgressBar';
import { levelForXp, progressInLevel, xpForNextLevel } from '@/lib/xp';
import {
  getAllLessons,
  getLessonsByTier,
  getBoss,
  TIERS,
} from '@/lib/content';
import { ACHIEVEMENTS } from '@/data/achievements';
import {
  parseProgressJson,
  progressStore,
  STORAGE_KEY,
} from '@/lib/progress';
import { pushToast } from '@/hooks/useToasts';

export function ProfilePage() {
  useTier(1);
  const progress = useProgress();
  const [confirmStep, setConfirmStep] = useState<0 | 1 | 2>(0);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const all = getAllLessons();
  const lessonsCompleted = progress.completedLessons.length;
  const challengesCompleted = Object.keys(progress.completedChallenges).length;
  // Total challenges across every authored lesson + boss + capstone.
  const totalChallenges = all.reduce((acc, l) => acc + l.challenges.length, 0);
  const lvl = levelForXp(progress.xp);
  const earnedSet = new Set(progress.achievements);

  function handleExport() {
    const data = JSON.stringify(progress, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `recon-academy-progress-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function handleImportClick() {
    setImportError(null);
    fileInputRef.current?.click();
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow re-selecting the same file later
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const result = parseProgressJson(parsed);
      if ('error' in result) {
        setImportError(result.error);
        return;
      }
      progressStore.importProgress(result);
      pushToast({
        title: 'Progress imported',
        body: 'Your saved state has been restored.',
        variant: 'success',
      });
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Failed to read progress file.',
      );
    }
  }

  function handleResetClick() {
    if (confirmStep === 0) {
      setConfirmStep(1);
      return;
    }
    if (confirmStep === 1) {
      setConfirmStep(2);
      return;
    }
    progressActions.resetAll();
    setConfirmStep(0);
    pushToast({
      title: 'Progress reset',
      body: `${STORAGE_KEY} cleared.`,
      variant: 'info',
    });
  }

  return (
    <div className="space-y-8 max-w-3xl">
      <header>
        <h1 className="text-3xl font-bold">Profile</h1>
        <p className="text-terminal-dim text-sm">
          Local-only. Stored in your browser&apos;s localStorage. No accounts,
          no sync, no server.
        </p>
      </header>

      <section className="panel p-4 space-y-3" aria-label="Stats summary">
        <div className="grid sm:grid-cols-3 gap-4">
          <Stat label="level" value={String(lvl)} />
          <Stat label="xp" value={String(progress.xp)} />
          <Stat
            label="streak"
            value={`${progress.streak.count} day${progress.streak.count === 1 ? '' : 's'}`}
            sub={`longest: ${progress.streak.longest}`}
          />
        </div>
        <ProgressBar
          value={progressInLevel(progress.xp)}
          label={`progress to level ${lvl + 1} (${xpForNextLevel(progress.xp)} xp)`}
        />
      </section>

      <section className="grid sm:grid-cols-2 gap-4" aria-label="Completion stats">
        <div className="panel p-4">
          <h2 className="text-sm uppercase tracking-widest text-[var(--accent)]">Lessons</h2>
          <p className="text-3xl font-bold">
            {lessonsCompleted} <span className="text-terminal-dim text-base">/ {all.length}</span>
          </p>
          <p className="text-xs text-terminal-dim">across {TIERS.length} tiers</p>
        </div>
        <div className="panel p-4">
          <h2 className="text-sm uppercase tracking-widest text-[var(--accent)]">Challenges</h2>
          <p className="text-3xl font-bold">
            {challengesCompleted} <span className="text-terminal-dim text-base">/ {totalChallenges}</span>
          </p>
          <p className="text-xs text-terminal-dim">solved across all lessons and bosses</p>
        </div>
      </section>

      <section aria-label="Tier progress">
        <h2 className="text-xl font-bold mb-3">Tier progress</h2>
        <div className="space-y-3">
          {TIERS.map((t) => {
            const lessons = getLessonsByTier(t.id);
            const boss = getBoss(t.id);
            const totalUnits = lessons.length + (boss ? 1 : 0);
            const doneLessons = lessons.filter((l) =>
              progress.completedLessons.includes(l.id),
            ).length;
            const bossDone = boss
              ? progress.completedLessons.includes(boss.id)
              : false;
            const done = doneLessons + (bossDone ? 1 : 0);
            const ratio = totalUnits === 0 ? 0 : done / totalUnits;
            return (
              <div key={t.id} className="panel p-4">
                <div className="flex items-baseline justify-between mb-2">
                  <span
                    className="text-xs uppercase tracking-widest"
                    style={{ color: t.accent }}
                  >
                    Tier {t.id} · {t.name}
                  </span>
                  <span className="text-xs text-terminal-dim">
                    {done} / {totalUnits}
                    {bossDone ? ' · boss ✓' : ''}
                  </span>
                </div>
                <ProgressBar value={ratio} />
              </div>
            );
          })}
        </div>
      </section>

      <section aria-label="Achievements">
        <h2 className="text-xl font-bold mb-3">
          Achievements{' '}
          <span className="text-sm text-terminal-dim font-normal">
            {earnedSet.size} / {ACHIEVEMENTS.length}
          </span>
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {ACHIEVEMENTS.map((a) => {
            const unlocked = earnedSet.has(a.id);
            return (
              <div
                key={a.id}
                className={`panel p-3 flex flex-col items-center text-center gap-1 transition-colors ${
                  unlocked
                    ? 'border-[var(--accent)]'
                    : 'opacity-50'
                }`}
                title={a.description}
                aria-label={`${unlocked ? 'Unlocked' : 'Locked'}: ${a.title} - ${a.description}`}
              >
                <span className="text-3xl" aria-hidden>
                  {unlocked ? a.icon : '🔒'}
                </span>
                <span className="text-xs font-bold text-terminal-fg">
                  {a.title}
                </span>
                <span className="text-[10px] text-terminal-dim leading-tight">
                  {a.description}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="panel p-4 space-y-3" aria-label="Settings">
        <h2 className="text-xl font-bold">Settings</h2>
        <ToggleRow
          label="CRT scanlines"
          hint="Adds a subtle horizontal scanline overlay."
          value={progress.settings.scanlines}
          onChange={(v) => progressActions.updateSettings({ scanlines: v })}
        />
        <ToggleRow
          label="Reduce motion"
          hint="Disables animations and the typewriter effect. Also respected from your OS preference."
          value={progress.settings.reduceMotion}
          onChange={(v) => progressActions.updateSettings({ reduceMotion: v })}
        />
        <ToggleRow
          label="Audio feedback"
          hint="Tiny synthesized beep on challenge success and failure. Off by default."
          value={progress.settings.audio}
          onChange={(v) => progressActions.updateSettings({ audio: v })}
        />
      </section>

      <section className="panel p-4 space-y-2" aria-label="Backup">
        <h2 className="text-xl font-bold">Backup</h2>
        <p className="text-sm text-terminal-dim">
          Export your progress to a JSON file, or import a previously
          exported file. Imports overwrite your current state.
        </p>
        <div className="flex gap-2 flex-wrap">
          <button type="button" className="btn" onClick={handleExport}>
            export progress (.json)
          </button>
          <button type="button" className="btn" onClick={handleImportClick}>
            import progress
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={handleImportFile}
            aria-label="Import progress JSON file"
          />
        </div>
        {importError && (
          <p className="text-sm text-red-400" role="alert">
            Import failed: {importError}
          </p>
        )}
      </section>

      <section className="panel p-4 border-red-500/40 space-y-2" aria-label="Danger zone">
        <h2 className="text-xl font-bold text-red-400">Danger zone</h2>
        <p className="text-sm text-terminal-dim">
          Reset all progress, XP, completed challenges, achievements, streaks,
          and settings. This cannot be undone.
        </p>
        {confirmStep === 0 && (
          <button
            type="button"
            className="btn border-red-500 text-red-400"
            onClick={handleResetClick}
          >
            reset progress
          </button>
        )}
        {confirmStep === 1 && (
          <div className="flex gap-2 flex-wrap items-center">
            <span className="text-sm text-red-300">Are you sure?</span>
            <button
              type="button"
              className="btn border-red-500 text-red-400"
              onClick={handleResetClick}
            >
              I&apos;m sure
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setConfirmStep(0)}
            >
              cancel
            </button>
          </div>
        )}
        {confirmStep === 2 && (
          <div className="flex gap-2 flex-wrap items-center">
            <span className="text-sm text-red-300">
              Final confirmation. This wipes everything.
            </span>
            <button
              type="button"
              className="btn border-red-500 text-red-400 hover:shadow-[0_0_24px_-8px_#ef4444]"
              onClick={handleResetClick}
            >
              yes, wipe everything
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setConfirmStep(0)}
            >
              cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-widest text-terminal-dim">{label}</div>
      <div className="text-2xl font-bold text-[var(--accent)]">{value}</div>
      {sub && <div className="text-[10px] text-terminal-dim">{sub}</div>}
    </div>
  );
}

function ToggleRow({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  // The wrapping <label> already supplies the input's accessible name
  // from the visible label + hint copy. A redundant `aria-label` on
  // the input would override the <label> and drop the hint from the
  // announced name, so we deliberately leave it off.
  return (
    <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
      <span>
        <span className="block text-sm text-terminal-fg">{label}</span>
        <span className="block text-xs text-terminal-dim">{hint}</span>
      </span>
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
        className="w-5 h-5 accent-[var(--accent)]"
      />
    </label>
  );
}
