'use client';

import { emitAppNotification } from '@/lib/notify-bus';

/** Remplace les alertes bloquantes par une notification non intrusive. */
export function showError(message: string): void {
  emitAppNotification({ title: 'Action impossible', message, tone: 'error' });
}

export function showSuccess(message: string): void {
  emitAppNotification({ title: 'Opération réussie', message, tone: 'success' });
}
