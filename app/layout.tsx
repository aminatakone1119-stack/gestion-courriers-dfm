import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { AppShell } from '@/components/layout/AppShell';
import { AppProviders } from '@/components/providers/AppProviders';

export const metadata: Metadata = {
  title: 'DFM Courrier - Gestion & Suivi des Courriers DFM-MTFPDS',
  description:
    'Application web de gestion et de suivi des courriers de la Direction des Finances et du Matériel (MTFPDS)',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body suppressHydrationWarning className="bg-[#f8f9fa] text-[#2F3A4C] antialiased">
        <AppProviders>
          <AppShell>{children}</AppShell>
        </AppProviders>
      </body>
    </html>
  );
}
