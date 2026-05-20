import { useEffect, useRef, useState } from 'react';
import { checkAnswer, type Challenge } from '@/lib/validate';
import { useProgress, progressActions } from '@/hooks/useProgress';
import { pushToast } from '@/hooks/useToasts';
import { playSuccess, playFailure } from '@/lib/audio';

interface ChallengeCardProps {
  challenge: Challenge;
  /** XP awarded when this challenge is solved (defaults to 25). */
  xp?: number;
  /** Optional 1-based index for nicer presentation. */
  index?: number;
}

const HINT_COST = 5;

function prefersReducedMotionOS(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function ChallengeCard({ challenge, xp = 25, index }: ChallengeCardProps) {
  const progress = useProgress();
  const completedRecord = progress.completedChallenges[challenge.id];
  const completed = !!completedRecord;
  const reduceMotion = progress.settings.reduceMotion || prefersReducedMotionOS();
  const audioOn = progress.settings.audio;

  const [input, setInput] = useState('');
  const [attempts, setAttempts] = useState(completedRecord?.attempts ?? 0);
  const [hintsRevealed, setHintsRevealed] = useState(
    completedRecord?.hintsUsed ?? 0,
  );
  const [shake, setShake] = useState(false);
  const [pulse, setPulse] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [xpFloat, setXpFloat] = useState<{ key: number; amount: number } | null>(null);
  const xpFloatTimer = useRef<number | null>(null);

  useEffect(() => {
    if (completed) setInput('');
  }, [completed]);

  useEffect(() => {
    return () => {
      if (xpFloatTimer.current) globalThis.clearTimeout(xpFloatTimer.current);
    };
  }, []);

  async function submit(value: string) {
    if (!value.trim() || busy || completed) return;
    setBusy(true);
    setErrorMsg(null);
    const ok = await checkAnswer(value, challenge);
    setBusy(false);
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    if (ok) {
      const awarded = progressActions.markChallengeComplete(challenge.id, xp, {
        attempts: nextAttempts,
        hintsUsed: hintsRevealed,
      });
      if (audioOn && !reduceMotion) playSuccess();
      if (!reduceMotion) {
        setPulse(true);
        if (awarded > 0) {
          const key = Date.now();
          setXpFloat({ key, amount: awarded });
          if (xpFloatTimer.current) globalThis.clearTimeout(xpFloatTimer.current);
          xpFloatTimer.current = globalThis.setTimeout(() => {
            setXpFloat(null);
          }, 1500) as unknown as number;
        }
        globalThis.setTimeout(() => setPulse(false), 800);
      }
      if (awarded > 0) {
        pushToast({
          title: 'Challenge solved',
          body: `+${awarded} XP`,
          variant: 'success',
        });
      }
    } else {
      if (audioOn && !reduceMotion) playFailure();
      if (!reduceMotion) {
        setShake(true);
        globalThis.setTimeout(() => setShake(false), 400);
      }
      setErrorMsg('That is not the answer. Try again.');
    }
  }

  function revealHint() {
    if (!challenge.hints || hintsRevealed >= challenge.hints.length) return;
    if (progress.xp >= HINT_COST) progressActions.spendXp(HINT_COST);
    setHintsRevealed((n) => n + 1);
  }

  const headerLabel =
    typeof index === 'number' ? `Challenge ${index}` : 'Challenge';

  return (
    <section
      className={`panel p-4 relative ${shake ? 'shake' : ''} ${pulse ? 'pulse-success' : ''}`}
      aria-labelledby={`${challenge.id}-title`}
    >
      {xpFloat && (
        <span key={xpFloat.key} className="xp-float" aria-hidden>
          +{xpFloat.amount} xp
        </span>
      )}
      <header className="flex items-baseline justify-between gap-2 mb-2">
        <h3
          id={`${challenge.id}-title`}
          className="text-sm uppercase tracking-widest text-[var(--accent)]"
        >
          {headerLabel}
        </h3>
        <div className="flex items-center gap-2 text-xs text-terminal-dim">
          <span>{challenge.type.replace(/_/g, ' ')}</span>
          <span aria-hidden>·</span>
          <span>+{xp} xp</span>
          {completed && (
            <span className="pill border-[var(--accent)] text-[var(--accent)]">solved</span>
          )}
        </div>
      </header>

      <div className="prose-recon mb-3 text-sm">
        <PromptRender text={challenge.prompt} />
      </div>

      {challenge.scaffold && (
        <pre className="mb-3 p-3 rounded bg-black/60 border border-terminal-line text-sm overflow-x-auto">
          <code>{challenge.scaffold}</code>
        </pre>
      )}

      {!completed && (
        <ChallengeInput
          challenge={challenge}
          value={input}
          onChange={setInput}
          onSubmit={submit}
          disabled={busy}
        />
      )}

      {errorMsg && !completed && (
        <p className="mt-2 text-sm text-red-400" role="alert">
          {errorMsg}
        </p>
      )}

      <footer className="mt-3 flex items-center justify-between text-xs text-terminal-dim">
        <span>
          attempts: <span className="text-terminal-fg">{attempts}</span>
        </span>
        {challenge.hints && challenge.hints.length > 0 && (
          <button
            type="button"
            className="btn text-xs px-2 py-1"
            onClick={revealHint}
            disabled={hintsRevealed >= (challenge.hints?.length ?? 0) || completed}
          >
            {hintsRevealed >= (challenge.hints?.length ?? 0)
              ? 'no more hints'
              : `reveal hint (-${HINT_COST} xp if available)`}
          </button>
        )}
      </footer>

      {challenge.hints && hintsRevealed > 0 && (
        <ul className="mt-3 space-y-1 border-t border-terminal-line pt-3">
          {challenge.hints.slice(0, hintsRevealed).map((h, i) => (
            <li key={i} className="text-sm text-terminal-fg">
              <span className="text-[var(--accent)]">hint {i + 1}:</span> {h}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PromptRender({ text }: { text: string }) {
  const parts = text.split(/```([\s\S]*?)```/g);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 1) {
          const body = part.replace(/^[a-zA-Z0-9_-]+\n/, '');
          return (
            <pre
              key={i}
              className="my-3 p-3 rounded bg-black/60 border border-terminal-line text-sm overflow-x-auto"
            >
              <code>{body}</code>
            </pre>
          );
        }
        return part.split(/\n{2,}/).map((para, j) =>
          para.trim() ? (
            <p key={`${i}-${j}`} className="my-2 whitespace-pre-wrap">
              {para}
            </p>
          ) : null,
        );
      })}
    </>
  );
}

interface InputProps {
  challenge: Challenge;
  value: string;
  onChange: (v: string) => void;
  onSubmit: (v: string) => void;
  disabled: boolean;
}

function ChallengeInput({ challenge, value, onChange, onSubmit, disabled }: InputProps) {
  if (challenge.type === 'multiple_choice') {
    return (
      <fieldset className="space-y-2">
        <legend className="sr-only">Choose an option</legend>
        {(challenge.options ?? []).map((opt, i) => (
          <label
            key={i}
            className={`flex items-center gap-2 p-2 rounded border border-terminal-line cursor-pointer hover:border-[var(--accent)] focus-within:border-[var(--accent)] ${
              value === opt ? 'border-[var(--accent)] accent-bg-dim' : ''
            }`}
          >
            <input
              type="radio"
              name={challenge.id}
              value={opt}
              checked={value === opt}
              onChange={(e) => onChange(e.target.value)}
              className="accent-[var(--accent)]"
            />
            <span className="text-sm">{opt}</span>
          </label>
        ))}
        <button
          type="button"
          className="btn-primary mt-2"
          onClick={() => onSubmit(value)}
          disabled={!value || disabled}
        >
          submit
        </button>
      </fieldset>
    );
  }

  const placeholder =
    challenge.type === 'command_completion'
      ? 'fill in the blank'
      : 'type your answer';
  const inputId = `${challenge.id}-input`;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(value);
      }}
      className="flex gap-2"
    >
      <label htmlFor={inputId} className="sr-only">
        Answer for {challenge.prompt}
      </label>
      <span className="self-center text-[var(--accent)] font-bold" aria-hidden>$</span>
      <input
        id={inputId}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-label={`Answer input for ${challenge.id}`}
        className="flex-1 px-3 py-2 rounded bg-black/40 border border-terminal-line focus:border-[var(--accent)] outline-none text-sm font-mono"
      />
      <button type="submit" className="btn-primary" disabled={!value.trim() || disabled}>
        submit
      </button>
    </form>
  );
}
