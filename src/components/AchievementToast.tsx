import { useEffect } from 'react';
import { useToasts, dismissToast, dismissAllToasts } from '@/hooks/useToasts';

const VARIANT_ICON: Record<string, string> = {
  achievement: '🏅',
  level: '⭐',
  success: '✓',
  info: 'ℹ',
};

export function AchievementToast() {
  const toasts = useToasts();

  // Escape dismisses the most recent toast.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      dismissAllToasts();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  if (toasts.length === 0) return null;
  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-xs"
      aria-live="polite"
      role="status"
    >
      {toasts.map((t) => {
        const icon = VARIANT_ICON[t.variant ?? 'info'];
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label={`Dismiss notification: ${t.title}`}
            className="panel p-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            style={{ borderColor: 'var(--accent)' }}
          >
            <div className="text-xs uppercase tracking-widest text-[var(--accent)] mb-1 flex items-center gap-2">
              <span aria-hidden>{icon}</span>
              <span>{t.title}</span>
            </div>
            {t.body && <div className="text-sm text-terminal-fg">{t.body}</div>}
          </button>
        );
      })}
    </div>
  );
}
