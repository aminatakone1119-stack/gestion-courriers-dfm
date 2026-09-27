'use client';

import React, { useEffect, useRef, useState } from 'react';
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
  const [navigatingTo, setNavigatingTo] = useState<string | null>(null);
  const mainRef = useRef<HTMLElement>(null);

  const toggleNavigation = () => {
    if (window.matchMedia('(min-width: 768px)').matches) {
      setCollapsed((value) => !value);
      return;
    }
    setMobileOpen((value) => !value);
  };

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

  useEffect(() => {
    setMobileOpen(false);
    const timer = window.setTimeout(() => setNavigatingTo(null), 0);
    mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    return () => window.clearTimeout(timer);
  }, [pathname]);

  const handleNavigationCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[href]');
    if (!link || link.target === '_blank' || link.hasAttribute('download')) return;

    const destination = new URL(link.href, window.location.href);
    if (destination.origin !== window.location.origin || destination.pathname === pathname) return;
    setNavigatingTo(destination.pathname);
  };

  useEffect(() => {
    if (!mobileOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [mobileOpen]);

  if (isAuthRoute || isDocumentEditorRoute) {
    return <>{children}</>;
  }

  if (adminRouteDenied || directriceSettingsRouteDenied) return null;

  return (
    <div className="relative flex h-screen overflow-hidden bg-background" onClickCapture={handleNavigationCapture}>
      {navigatingTo&&<div className="navigation-progress" role="progressbar" aria-label="Chargement de la page"/>}
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((value) => !value)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        navigatingTo={navigatingTo}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          onToggleMenu={toggleNavigation}
        />

        <main ref={mainRef} className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div key={pathname} className="page-route-enter mx-auto max-w-7xl space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
};
