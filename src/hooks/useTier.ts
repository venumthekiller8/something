import { useEffect } from 'react';
import type { TierId } from '@/lib/content';

/**
 * Sets the active tier accent color by writing data-tier on <body>.
 * The CSS in styles/index.css picks it up and re-themes the whole page.
 */
export function useTier(tier: TierId | null): void {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const prev = document.body.getAttribute('data-tier');
    if (tier !== null) {
      document.body.setAttribute('data-tier', String(tier));
    }
    return () => {
      if (prev === null) document.body.removeAttribute('data-tier');
      else document.body.setAttribute('data-tier', prev);
    };
  }, [tier]);
}
