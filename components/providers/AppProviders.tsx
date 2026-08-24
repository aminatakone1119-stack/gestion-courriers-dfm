'use client';

import React from 'react';
import { NotificationProvider } from '@/contexts/NotificationContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { PreferencesProvider } from '@/contexts/PreferencesContext';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <NotificationProvider>
      <AuthProvider><PreferencesProvider>{children}</PreferencesProvider></AuthProvider>
    </NotificationProvider>
  );
}
