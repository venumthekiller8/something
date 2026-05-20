import { useEffect, useState } from 'react';
import {
  type Toast,
  getToasts,
  subscribeToasts,
  pushToast,
  dismissToast,
  dismissAllToasts,
} from '@/lib/toasts';

export type { Toast } from '@/lib/toasts';
export { pushToast, dismissToast, dismissAllToasts };

export function useToasts(): Toast[] {
  const [toasts, setToasts] = useState<Toast[]>(() => getToasts());
  useEffect(() => {
    setToasts(getToasts());
    return subscribeToasts(setToasts);
  }, []);
  return toasts;
}
