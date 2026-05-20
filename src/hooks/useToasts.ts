import { useEffect, useState } from 'react';

export interface Toast {
  id: number;
  title: string;
  body?: string;
  /** ms; defaults to 3500 */
  ttl?: number;
}

type Listener = (toasts: Toast[]) => void;

let queue: Toast[] = [];
let nextId = 1;
const listeners = new Set<Listener>();

function emit() {
  for (const l of listeners) l([...queue]);
}

export function pushToast(t: Omit<Toast, 'id'>): number {
  const id = nextId++;
  const ttl = t.ttl ?? 3500;
  queue = [...queue, { ...t, id, ttl }];
  emit();
  setTimeout(() => {
    queue = queue.filter((x) => x.id !== id);
    emit();
  }, ttl);
  return id;
}

export function dismissToast(id: number): void {
  queue = queue.filter((t) => t.id !== id);
  emit();
}

export function useToasts(): Toast[] {
  const [toasts, setToasts] = useState<Toast[]>([...queue]);
  useEffect(() => {
    listeners.add(setToasts);
    return () => {
      listeners.delete(setToasts);
    };
  }, []);
  return toasts;
}
