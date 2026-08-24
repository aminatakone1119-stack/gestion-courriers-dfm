'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useAuth, useCurrentUser } from '@/contexts/AuthContext';
import { canAdminSecurityAccessRoute } from '@/lib/authorization/admin-route-access';

interface AppShellProps {
  children: React.ReactNode;
}

const AUTH_ROUTES = ['/connexion', '/login'];

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { loading } = useAuth();
  const activeUser = useCurrentUser();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAuthRoute = AUTH_ROUTES.some(
    (route) => pathname === route || pathname?.startsWith(`${route}/`)
  );
  const isDocumentEditorRoute = pathname === '/impression' || pathname?.startsWith('/impression/');

  const adminRouteDenied =
    !isAuthRoute && !loading && activeUser.roleCode === 'ADMIN_SECURITE' &&
    !canAdminSecurityAccessRoute(pathname);

  const directriceSettingsRouteDenied =
    !isAuthRoute &&
    !loading &&
    activeUser.roleCode === 'DIRECTRICE' &&
    (pathname === '/administration' ||
      pathname?.startsWith('/administration/') ||
      pathname === '/configuration' ||
      pathname?.startsWith('/configuration/'));

  useEffect(() => {
    if (adminRouteDenied) router.replace('/administration');
    if (directriceSettingsRouteDenied) router.replace('/');
  }, [adminRouteDenied, directriceSettingsRouteDenied, router]);

  if (isAuthRoute || isDocumentEditorRoute) {
    return <>{children}</>;
  }

  if (adminRouteDenied || directriceSettingsRouteDenied) return null;

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header onOpenMobileMenu={() => setMobileOpen(true)} />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
};
