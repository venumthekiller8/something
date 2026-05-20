import { useState } from 'react';
import { useProgress, progressActions } from '@/hooks/useProgress';
import { useTier } from '@/hooks/useTier';
import { ProgressBar } from '@/components/ProgressBar';
import { levelForXp, progressInLevel, xpForNextLevel } from '@/lib/xp';
import { getAllLessons, TIERS } from '@/lib/content';

export function ProfilePage() {
  useTier(1);
  const progress = useProgress();
  const [confirming, setConfirming] = useState(false);

  const all = getAllLessons();
  const lessonsCompleted = progress.completedLessons.length;
  const challengesCompleted = Object.keys(progress.completedChallenges).length;
  const lvl = levelForXp(progress.xp);

  return (
    <div className="space-y-8 max-w-3xl">
      <header>
        <h1 className="text-3xl font-bold">Profile</h1>
        <p className="text-terminal-dim text-sm">
          Local-only. Stored in your browser's localStorage. No accounts, no
          sync, no server.
        </p>
      </header>

      <section className="panel p-4 space-y-3">
        <div className="grid sm:grid-cols-3 gap-4">
          <Stat label="level" value={String(lvl)} />
          <Stat label="xp" value={String(progress.xp)} />
          <Stat label="streak" value={`${progress.streak.count} day${progress.streak.count === 1 ? '' : 's'}`} />
        </div>
        <ProgressBar
          value={progressInLevel(progress.xp)}
          label={`progress to level ${lvl + 1} (${xpForNextLevel(progress.xp)} xp)`}
        />
      </section>

      <section className="grid sm:grid-cols-2 gap-4">
        <div className="panel p-4">
          <h2 className="text-sm uppercase tracking-widest text-[var(--accent)]">Lessons</h2>
          <p className="text-3xl font-bold">{lessonsCompleted} / {all.length}</p>
          <p className="text-xs text-terminal-dim">across {TIERS.length} tiers</p>
        </div>
        <div className="panel p-4">
          <h2 className="text-sm uppercase tracking-widest text-[var(--accent)]">Challenges</h2>
          <p className="text-3xl font-bold">{challengesCompleted}</p>
          <p className="text-xs text-terminal-dim">solved across all lessons and bosses</p>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold mb-3">Achievements</h2>
        <p className="text-terminal-dim text-sm mb-3">
          The achievement catalog lands with FEAT-003. Slots reserved.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="panel aspect-square flex items-center justify-center text-3xl text-terminal-dim/60"
            >
              ?
            </div>
          ))}
        </div>
      </section>

      <section className="panel p-4 space-y-3">
        <h2 className="text-xl font-bold">Settings</h2>
        <ToggleRow
          label="CRT scanlines"
          hint="Adds a subtle horizontal scanline overlay."
          value={progress.settings.scanlines}
          onChange={(v) => progressActions.updateSettings({ scanlines: v })}
        />
        <ToggleRow
          label="Reduce motion"
          hint="Disables animations and the typewriter effect."
          value={progress.settings.reduceMotion}
          onChange={(v) => progressActions.updateSettings({ reduceMotion: v })}
        />
      </section>

      <section className="panel p-4 border-red-500/40 space-y-2">
        <h2 className="text-xl font-bold text-red-400">Danger zone</h2>
        <p className="text-sm text-terminal-dim">
          Reset all progress, XP, completed challenges, and settings.
          This cannot be undone.
        </p>
        {confirming ? (
          <div className="flex gap-2">
            <button
              type="button"
              className="btn border-red-500 text-red-400 hover:shadow-[0_0_24px_-8px_#ef4444]"
              onClick={() => {
                progressActions.resetAll();
                setConfirming(false);
              }}
            >
              yes, wipe everything
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setConfirming(false)}
            >
              cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn border-red-500 text-red-400"
            onClick={() => setConfirming(true)}
          >
            reset progress
          </button>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-widest text-terminal-dim">{label}</div>
      <div className="text-2xl font-bold text-[var(--accent)]">{value}</div>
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
