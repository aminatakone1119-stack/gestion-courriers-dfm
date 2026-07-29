'use client';

import { useEffect } from 'react';
import { DFM_DATA_CHANGED_EVENT } from '@/lib/notify-bus';

/** Recharge les données locales quand le store change (même onglet). */
export function useDfmDataRefresh(onRefresh: () => void, deps: unknown[] = []) {
  useEffect(() => {
    const run = () => onRefresh();
    const timer = setTimeout(run, 0);
    window.addEventListener('storage', run);
    window.addEventListener(DFM_DATA_CHANGED_EVENT, run);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('storage', run);
      window.removeEventListener(DFM_DATA_CHANGED_EVENT, run);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
