import { useEffect, useState } from 'react';

interface TerminalProps {
  /** Static lines (no animation). Mutually exclusive with `script`. */
  lines?: string[];
  /** Animated playback: each entry is a typed line. */
  script?: string[];
  /** ms between characters when scripted. */
  speed?: number;
  /** Title shown in the fake titlebar. */
  title?: string;
  className?: string;
}

/**
 * A purely presentational terminal window. Two modes:
 *   - Pass `lines` for a static block of text.
 *   - Pass `script` for a typewriter playback.
 * Honors prefers-reduced-motion: if the user wants reduced motion,
 * scripted lines are rendered all-at-once.
 */
export function Terminal({
  lines,
  script,
  speed = 28,
  title = 'recon@academy:~',
  className = '',
}: TerminalProps) {
  const [played, setPlayed] = useState<string[]>([]);
  const [current, setCurrent] = useState('');

  useEffect(() => {
    if (!script || script.length === 0) return;
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setPlayed(script);
      setCurrent('');
      return;
    }
    let cancelled = false;
    let lineIdx = 0;
    let charIdx = 0;
    setPlayed([]);
    setCurrent('');
    const tick = () => {
      if (cancelled) return;
      if (lineIdx >= script.length) return;
      const line = script[lineIdx];
      if (charIdx <= line.length) {
        setCurrent(line.slice(0, charIdx));
        charIdx++;
        setTimeout(tick, speed);
      } else {
        setPlayed((p) => [...p, line]);
        setCurrent('');
        lineIdx++;
        charIdx = 0;
        setTimeout(tick, speed * 6);
      }
    };
    tick();
    return () => {
      cancelled = true;
    };
  }, [script, speed]);

  const body = lines ?? played;

  return (
    <div className={`panel overflow-hidden ${className}`}>
      <div className="flex items-center gap-2 px-3 py-2 border-b border-terminal-line bg-terminal-line/40">
        <span className="w-3 h-3 rounded-full bg-red-500/80" aria-hidden />
        <span className="w-3 h-3 rounded-full bg-yellow-500/80" aria-hidden />
        <span className="w-3 h-3 rounded-full bg-green-500/80" aria-hidden />
        <span className="ml-3 text-xs text-terminal-dim truncate">{title}</span>
      </div>
      <pre className="p-4 text-sm leading-relaxed whitespace-pre-wrap break-words text-terminal-fg min-h-[8rem]">
        {body.map((l, i) => (
          <div key={i}>
            <span className="text-[var(--accent)]">$</span> {l}
          </div>
        ))}
        {script && current ? (
          <div>
            <span className="text-[var(--accent)]">$</span>{' '}
            <span className="caret">{current}</span>
          </div>
        ) : null}
      </pre>
    </div>
  );
}
