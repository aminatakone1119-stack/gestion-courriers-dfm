'use client';

import React from 'react';
import Link from 'next/link';
import { useNotifications } from '@/contexts/NotificationContext';
import { Bell, CheckCheck, Trash2, ArrowRight } from 'lucide-react';

export default function NotificationsPage() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearAll, remove } =
    useNotifications();

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Notifications</h1>
          <p className="text-xs text-slate-500 mt-1">
            {unreadCount > 0
              ? `${unreadCount} non lue${unreadCount > 1 ? 's' : ''}`
              : 'Aucune notification non lue'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={markAllAsRead}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Tout marquer comme lu
          </button>
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Vider
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
        {notifications.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Bell className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-600">Aucune notification</p>
            <p className="text-xs text-slate-400">
              Les actions sur les courriers apparaîtront ici.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {notifications.map((n) => (
              <li
                key={n.id}
                className={`px-4 py-3.5 flex items-start gap-3 ${n.read ? 'bg-white' : 'bg-brand-50/40'}`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-slate-900">{n.title}</p>
                    {!n.read && (
                      <span className="w-1.5 h-1.5 rounded-full bg-brand-600 shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">{n.message}</p>
                  <p className="text-[10px] text-slate-400 mt-1.5">
                    {new Date(n.createdAt).toLocaleString('fr-FR')}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => markAsRead(n.id)}
                      className="text-[10px] font-semibold text-brand-600 px-2 py-1 rounded-lg hover:bg-brand-50"
                    >
                      Lu
                    </button>
                  )}
                  {n.href && (
                    <Link
                      href={n.href}
                      onClick={() => markAsRead(n.id)}
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 px-2 py-1 rounded-lg hover:bg-slate-50"
                    >
                      Ouvrir
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => remove(n.id)}
                    className="text-[10px] font-semibold text-slate-400 px-2 py-1 rounded-lg hover:bg-slate-50"
                    aria-label="Supprimer"
                  >
                    ×
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
