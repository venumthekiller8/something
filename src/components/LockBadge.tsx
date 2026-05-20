interface LockBadgeProps {
  reason?: string | null;
  className?: string;
}

export function LockBadge({ reason, className = '' }: LockBadgeProps) {
  return (
    <span
      className={`pill border-terminal-line text-terminal-dim ${className}`}
      title={reason ?? 'Locked'}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-3 h-3"
        aria-hidden
      >
        <rect x="4" y="11" width="16" height="9" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </svg>
      locked
    </span>
  );
}
