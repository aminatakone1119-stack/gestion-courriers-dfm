/** Bus d’événements app — domaine → UI sans importer React. */

export type AppNotifyPayload = {
  title: string;
  message: string;
  tone?: 'info' | 'success' | 'warning' | 'error';
  href?: string;
  persist?: boolean;
  durationMs?: number;
};

export const DFM_NOTIFY_EVENT = 'dfm:notify';
export const DFM_DATA_CHANGED_EVENT = 'dfm:data-changed';

export function emitAppNotification(payload: AppNotifyPayload): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(DFM_NOTIFY_EVENT, { detail: payload }));
}

/** Rafraîchit listes / badges dans le même onglet. */
export function emitDataChanged(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(DFM_DATA_CHANGED_EVENT));
}
