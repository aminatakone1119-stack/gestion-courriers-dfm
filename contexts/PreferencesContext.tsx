'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useCurrentUser } from '@/contexts/AuthContext';

export type UserPreferences = {
  theme: 'system' | 'light' | 'dark';
  accent: 'blue' | 'red' | 'green' | 'violet' | 'orange';
  density: 'comfortable' | 'compact';
  fontSize: 'small' | 'normal' | 'large';
  language: 'fr' | 'en';
  dateFormat: 'DD/MM/YYYY';
  courierView: 'table' | 'list';
  notifications: Record<string, boolean>;
};

const defaults: UserPreferences = {
  theme: 'system', accent: 'violet', density: 'comfortable', fontSize: 'normal',
  language: 'fr', dateFormat: 'DD/MM/YYYY', courierView: 'table',
  notifications: { newMail: true, assignments: true, instructions: true, deadlines: true, overdue: true, actions: true, decisions: true, system: true, inApp: true, email: false },
};

const Context = createContext<{ preferences: UserPreferences; save: (next: UserPreferences) => void } | null>(null);

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const user = useCurrentUser();
  const key = `dfm-preferences:${user.id}`;
  const [preferences, setPreferences] = useState<UserPreferences>(defaults);

  useEffect(() => {
    try { setPreferences({ ...defaults, ...JSON.parse(localStorage.getItem(key) || '{}') }); } catch { setPreferences(defaults); }
    void import('@/lib/org-client').then(({ getMyPreferences }) => getMyPreferences()).then(remote => { if (remote) { const merged = { ...defaults, ...remote }; setPreferences(merged); localStorage.setItem(key, JSON.stringify(merged)); } }).catch(() => undefined);
  }, [key]);

  useEffect(() => {
    const root = document.documentElement;
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    root.classList.toggle('dark', preferences.theme === 'dark' || (preferences.theme === 'system' && systemDark));
    root.dataset.accent = preferences.accent;
    root.dataset.density = preferences.density;
    root.dataset.fontSize = preferences.fontSize;
  }, [preferences]);

  const value = useMemo(() => ({ preferences, save: (next: UserPreferences) => { setPreferences(next); localStorage.setItem(key, JSON.stringify(next)); void import('@/lib/org-client').then(({ saveMyPreferences }) => saveMyPreferences(next)).catch(() => undefined); } }), [key, preferences]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function usePreferences() {
  const value = useContext(Context);
  if (!value) throw new Error('PreferencesProvider manquant');
  return value;
}
