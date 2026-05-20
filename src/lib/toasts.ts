/**
 * Tiny pub/sub toast queue. Lives in the engine layer (no React) so that
 * code outside the component tree (e.g., the progress store) can publish
 * toasts without taking a React dependency. The `useToasts` hook in
 * src/hooks/useToasts.ts is a thin subscriber over this queue.
 */

export interface Toast {
  id: number;
  title: string;
  body?: string;
  /** ms; defaults to 3500 */
  ttl?: number;
  /** Optional visual variant; defaults to 'info'. */
  variant?: 'info' | 'success' | 'achievement' | 'level';
}

type Listener = (toasts: Toast[]) => void;

let queue: Toast[] = [];
let nextId = 1;
const listeners = new Set<Listener>();
const pendingTimers = new Map<number, ReturnType<typeof setTimeout>>();

function emit() {
  const snap = [...queue];
  for (const l of listeners) l(snap);
}

export function pushToast(t: Omit<Toast, 'id'>): number {
  const id = nextId++;
  const ttl = t.ttl ?? 3500;
  queue = [...queue, { ...t, id, ttl }];
  emit();
  const timer = globalThis.setTimeout(() => {
    pendingTimers.delete(id);
    queue = queue.filter((x) => x.id !== id);
    emit();
  }, ttl);
  pendingTimers.set(id, timer);
  return id;
}

export function dismissToast(id: number): void {
  const before = queue.length;
  queue = queue.filter((t) => t.id !== id);
  const t = pendingTimers.get(id);
  if (t) {
    globalThis.clearTimeout(t);
    pendingTimers.delete(id);
  }
  if (queue.length !== before) emit();
}

/**
 * Clear the toast queue AND cancel every in-flight TTL timer.
 *
 * Cancelling the timers is the load-bearing part: without it, a
 * trailing `setTimeout` callback would still fire on an empty queue
 * and trigger a `setState` in `useToasts` subscribers after the test
 * (or the user) has navigated away. The timer-cancel is folded into
 * this single API so any caller of `dismissAllToasts` gets clean
 * shutdown for free, both in tests (`beforeEach` / `afterEach`) and
 * in production navigation paths.
 */
export function dismissAllToasts(): void {
  for (const t of pendingTimers.values()) globalThis.clearTimeout(t);
  pendingTimers.clear();
  if (queue.length === 0) return;
  queue = [];
  emit();
}

export function subscribeToasts(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function getToasts(): Toast[] {
  return [...queue];
}
