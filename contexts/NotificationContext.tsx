'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Info, X, Bell } from 'lucide-react';
import { DFM_DATA_CHANGED_EVENT, DFM_NOTIFY_EVENT } from '@/lib/notify-bus';

export type NotificationTone = 'info' | 'success' | 'warning' | 'error';

export type AppNotification = {
  id: string;
  title: string;
  message: string;
  tone: NotificationTone;
  createdAt: string;
  read: boolean;
  href?: string;
};

type NotifyInput = {
  title: string;
  message: string;
  tone?: NotificationTone;
  href?: string;
  /** Si false, toast uniquement (pas d’inbox). Défaut: true */
  persist?: boolean;
  durationMs?: number;
};

type ToastItem = AppNotification & { durationMs: number };

type NotificationContextValue = {
  notifications: AppNotification[];
  unreadCount: number;
  notify: (input: NotifyInput) => string;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  remove: (id: string) => void;
  clearAll: () => void;
};

const STORAGE_KEY = 'dfm_notifications_v1';
const NotificationContext = createContext<NotificationContextValue | null>(null);

function toneClasses(tone: NotificationTone) {
  switch (tone) {
    case 'success':
      return 'border-emerald-200 bg-emerald-50 text-emerald-900';
    case 'warning':
      return 'border-amber-200 bg-amber-50 text-amber-950';
    case 'error':
      return 'border-red-200 bg-red-50 text-red-900';
    default:
      return 'border-slate-200 bg-white text-slate-900';
  }
}

function ToneIcon({ tone }: { tone: NotificationTone }) {
  const className = 'w-4 h-4 shrink-0 mt-0.5';
  if (tone === 'success') return <CheckCircle2 className={`${className} text-emerald-600`} />;
  if (tone === 'warning') return <AlertCircle className={`${className} text-amber-600`} />;
  if (tone === 'error') return <AlertCircle className={`${className} text-red-600`} />;
  return <Info className={`${className} text-indigo-600`} />;
}

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) setNotifications(JSON.parse(raw) as AppNotification[]);
      } catch {
        // ignore
      }
      try {
        const { isSupabaseDataMode } = await import('@/lib/data-mode');
        if (isSupabaseDataMode()) {
          const { listMyNotificationsAction } = await import('@/app/actions/pilotage');
          const res = await listMyNotificationsAction();
          if (!cancelled && res.ok) {
            setNotifications(
              res.data.map((n) => ({
                id: n.id,
                title: n.title,
                message: n.message,
                tone: (n.tone as NotificationTone) || 'info',
                createdAt: n.createdAt,
                read: n.read,
                href: n.href,
              }))
            );
          }
        }
      } catch {
        // table absente ou hors session — garder localStorage
      }
      if (!cancelled) setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Synchronise les notifications créées par une autre action ou une autre session,
  // sans exiger un rafraîchissement manuel de la page.
  useEffect(() => {
    const refreshRemote = async () => {
      const { isSupabaseDataMode } = await import('@/lib/data-mode');
      if (!isSupabaseDataMode()) return;
      const { listMyNotificationsAction } = await import('@/app/actions/pilotage');
      const res = await listMyNotificationsAction();
      if (!res.ok) return;
      setNotifications(res.data.map((n) => ({
        id: n.id, title: n.title, message: n.message,
        tone: (n.tone as NotificationTone) || 'info', createdAt: n.createdAt,
        read: n.read, href: n.href,
      })));
    };
    const onVisibility = () => { if (document.visibilityState === 'visible') void refreshRemote(); };
    window.addEventListener('focus', onVisibility);
    window.addEventListener(DFM_DATA_CHANGED_EVENT, refreshRemote);
    const timer = window.setInterval(() => void refreshRemote(), 30_000);
    return () => { window.removeEventListener('focus', onVisibility); window.removeEventListener(DFM_DATA_CHANGED_EVENT, refreshRemote); window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications.slice(0, 100)));
    } catch {
      // ignore
    }
  }, [notifications, hydrated]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (input: NotifyInput) => {
      const id = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const item: AppNotification = {
        id,
        title: input.title,
        message: input.message,
        tone: input.tone ?? 'info',
        createdAt: new Date().toISOString(),
        read: false,
        href: input.href,
      };

      if (input.persist !== false) {
        setNotifications((prev) => [item, ...prev].slice(0, 100));
        void import('@/lib/data-mode').then(({ isSupabaseDataMode }) => {
          if (!isSupabaseDataMode()) return;
          void import('@/app/actions/pilotage').then(({ createMyNotificationAction }) => {
            void createMyNotificationAction({
              title: input.title,
              message: input.message,
              tone: input.tone ?? 'info',
              href: input.href,
            }).then((res) => {
              if (!res.ok) return;
              setNotifications((prev) =>
                prev.map((n) => (n.id === id ? { ...n, id: res.data.id } : n))
              );
            });
          });
        });
      }

      const durationMs = input.durationMs ?? 4200;
      setToasts((prev) => [...prev, { ...item, durationMs }]);
      window.setTimeout(() => dismissToast(id), durationMs);

      return id;
    },
    [dismissToast]
  );

  useEffect(() => {
    const onBus = (event: Event) => {
      const detail = (event as CustomEvent<NotifyInput>).detail;
      if (!detail?.title) return;
      notify(detail);
    };
    window.addEventListener(DFM_NOTIFY_EVENT, onBus);
    return () => window.removeEventListener(DFM_NOTIFY_EVENT, onBus);
  }, [notify]);

  const markAsRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    void import('@/lib/data-mode').then(({ isSupabaseDataMode }) => {
      if (!isSupabaseDataMode()) return;
      void import('@/app/actions/pilotage').then(({ markNotificationReadAction }) => {
        void markNotificationReadAction(id);
      });
    });
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    void import('@/lib/data-mode').then(({ isSupabaseDataMode }) => {
      if (!isSupabaseDataMode()) return;
      void import('@/app/actions/pilotage').then(({ markAllNotificationsReadAction }) => {
        void markAllNotificationsReadAction();
      });
    });
  }, []);

  const remove = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    dismissToast(id);
  }, [dismissToast]);

  const clearAll = useCallback(() => setNotifications([]), []);

  const value = useMemo<NotificationContextValue>(
    () => ({
      notifications,
      unreadCount: notifications.filter((n) => !n.read).length,
      notify,
      markAsRead,
      markAllAsRead,
      remove,
      clearAll,
    }),
    [notifications, notify, markAsRead, markAllAsRead, remove, clearAll]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}

      <div
        className="fixed bottom-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2 pointer-events-none px-4 sm:px-0"
        aria-live="polite"
      >
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              className={`pointer-events-auto rounded-xl border shadow-sm p-3 ${toneClasses(toast.tone)}`}
            >
              <div className="flex items-start gap-2.5">
                <ToneIcon tone={toast.tone} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold leading-tight">{toast.title}</p>
                  <p className="text-[11px] mt-0.5 opacity-90 leading-snug">{toast.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="p-1 rounded-lg hover:bg-black/5"
                  aria-label="Fermer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications doit être utilisé dans NotificationProvider');
  }
  return ctx;
}

/** Icône cloche optionnelle — utilisable dans le Header */
export function NotificationBellButton() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearAll } = useNotifications();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
        aria-label="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[14px] h-3.5 px-1 rounded-full bg-brand-600 text-white text-[9px] font-bold flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-slate-200 z-50 overflow-hidden animate-fade-in">
          <div className="px-3 py-2.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
            <p className="text-xs font-bold text-slate-900">Notifications</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={markAllAsRead}
                className="text-[10px] font-semibold text-brand-600 hover:underline"
              >
                Tout lu
              </button>
              <button
                type="button"
                onClick={clearAll}
                className="text-[10px] font-semibold text-slate-500 hover:underline"
              >
                Vider
              </button>
            </div>
          </div>
          <div className="max-h-72 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="text-[11px] text-slate-500 p-4 text-center">Aucune notification</p>
            ) : (
              notifications.slice(0, 12).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    markAsRead(n.id);
                    if (n.href) window.location.href = n.href;
                    setOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2.5 border-b border-slate-50 hover:bg-slate-50 ${
                    n.read ? 'opacity-70' : 'bg-brand-50/40'
                  }`}
                >
                  <p className="text-[11px] font-bold text-slate-900">{n.title}</p>
                  <p className="text-[10px] text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                </button>
              ))
            )}
          </div>
          <div className="border-t border-slate-100 p-2">
            <Link
              href="/notifications"
              onClick={() => setOpen(false)}
              className="block text-center text-[11px] font-semibold text-brand-600 py-1.5 rounded-lg hover:bg-brand-50"
            >
              Voir toutes les notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
