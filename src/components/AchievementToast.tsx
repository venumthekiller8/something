import { useToasts, dismissToast } from '@/hooks/useToasts';

export function AchievementToast() {
  const toasts = useToasts();
  if (toasts.length === 0) return null;
  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-xs"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => dismissToast(t.id)}
          className="panel p-3 text-left hover:border-[var(--accent)] transition-colors"
          style={{ borderColor: 'var(--accent)' }}
        >
          <div className="text-xs uppercase tracking-widest text-[var(--accent)] mb-1">
            {t.title}
          </div>
          {t.body && <div className="text-sm text-terminal-fg">{t.body}</div>}
        </button>
      ))}
    </div>
  );
}
