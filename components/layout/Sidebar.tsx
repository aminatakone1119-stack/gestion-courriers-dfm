'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DfmStore, OrgConfig } from '@/lib/mock-store';
import { roleLabel } from '@/lib/role-labels';
import { useCurrentUser } from '@/contexts/AuthContext';
import { useNotifications } from '@/contexts/NotificationContext';
import { DFM_DATA_CHANGED_EVENT } from '@/lib/notify-bus';
import { isNavigationItemActive } from '@/lib/navigation-active';
import {
  LayoutDashboard,
  Inbox,
  FileCheck,
  FileSignature,
  CheckSquare,
  Send,
  Sliders,
  ShieldAlert,
  UserCheck2,
  ChevronLeft,
  ChevronRight,
  FilePlus,
  Building2,
  Search,
  Clock,
  Archive,
  X
} from 'lucide-react';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  navigatingTo?: string | null;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  navigatingTo,
}) => {
  const pathname = usePathname();
  const activeUser = useCurrentUser();
  const { notifications, markAsRead } = useNotifications();
  const [orgConfig, setOrgConfig] = useState<OrgConfig>(DfmStore.getOrgConfig());

  useEffect(() => {
    const refresh = () => {
      setOrgConfig(DfmStore.getOrgConfig());
    };

    const timer = setTimeout(refresh, 0);

    window.addEventListener('storage', refresh);
    window.addEventListener(DFM_DATA_CHANGED_EVENT, refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('storage', refresh);
      window.removeEventListener(DFM_DATA_CHANGED_EVENT, refresh);
    };
  }, [pathname]);

  useEffect(() => {
    const notificationIds = notifications
      .filter((notification) =>
        !notification.read &&
        notification.href &&
        (pathname === notification.href || pathname.startsWith(`${notification.href}/`))
      )
      .map((notification) => notification.id);

    if (!notificationIds.length) return;
    const timer = window.setTimeout(() => {
      notificationIds.forEach(markAsRead);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [markAsRead, notifications, pathname]);

  const unreadForMenu = (href: string) => {
    const count = notifications.filter(
      (notification) =>
        !notification.read &&
        notification.href &&
        (notification.href === href || notification.href.startsWith(`${href}/`))
    ).length;
    return count > 0 ? count : undefined;
  };
  const isDirection = activeUser.roleCode === 'DIRECTRICE' || activeUser.roleCode === 'DFM_ADJOINTE';
  const isDirectrice = activeUser.roleCode === 'DIRECTRICE';
  const isSecurityAdmin = activeUser.roleCode === 'ADMIN_SECURITE';
  const isAdministrationRole = isSecurityAdmin || activeUser.roleCode === 'SUPER_ADMIN';

  const administrationNavItems = [
    { title: 'Tableau de bord', href: '/administration', icon: LayoutDashboard, show: true, badge: undefined },
    { title: 'Utilisateurs', href: '/administration/utilisateurs', icon: UserCheck2, show: true, badge: undefined },
    { title: 'Rôles & permissions', href: '/administration/roles', icon: ShieldAlert, show: true, badge: undefined },
    { title: 'Organisation & unités', href: '/administration/organisation', icon: Building2, show: true, badge: undefined },
    { title: 'Configuration', href: '/administration/configuration', icon: Sliders, show: true, badge: undefined },
    { title: 'Workflows', href: '/administration/workflows', icon: FileCheck, show: true, badge: undefined },
    { title: 'Journal d’audit', href: '/administration/audit', icon: Archive, show: DfmStore.hasPermission(activeUser, 'audit.lire'), badge: undefined },
    { title: 'Profil & Paramètres', href: '/parametres/profil', icon: UserCheck2, show: true, badge: undefined },
  ];

  // Single continuous menu items list without section delimiters
  const navItems = [
    { title: 'Tableau de bord', href: '/', icon: LayoutDashboard, show: !isSecurityAdmin },
    {
      title: 'À examiner',
      href: '/a-examiner',
      icon: FileCheck,
      show: DfmStore.hasPermission(activeUser, 'courrier.examiner'),
      badge: unreadForMenu('/a-examiner'),
    },
    {
      title: 'À signer',
      href: '/a-signer',
      icon: FileSignature,
      show: isDirectrice && DfmStore.hasPermission(activeUser, 'signature.appliquer'),
      badge: unreadForMenu('/a-signer'),
    },
    {
      title: 'Suivi des courriers',
      href: '/suivi-courriers',
      icon: Search,
      show: isDirection || activeUser.roleCode === 'SECRETAIRE_COURRIER',
      badge: unreadForMenu('/suivi-courriers'),
    },
    {
      title: 'Échéances et alertes',
      href: '/echeances',
      icon: Clock,
      show: !isSecurityAdmin && (isDirection || activeUser.roleCode !== 'SECRETAIRE_COURRIER'),
    },
    {
      title: 'Courriers Entrants',
      href: '/courriers-entrants',
      icon: Inbox,
      show: DfmStore.hasPermission(activeUser, 'courrier.entrant.lire'),
      badge: unreadForMenu('/courriers-entrants'),
    },
    {
      title: 'Courriers Sortants',
      href: '/courriers-sortants',
      icon: Send,
      show: DfmStore.hasPermission(activeUser, 'courrier.sortant.lire'),
      badge: unreadForMenu('/courriers-sortants'),
    },
    {
      title: 'Enregistrer un entrant',
      href: '/courriers-entrants/nouveau',
      icon: FilePlus,
      show: DfmStore.hasPermission(activeUser, 'courrier.entrant.creer'),
    },
    {
      title: 'Enregistrer un sortant',
      href: '/courriers-sortants/nouveau',
      icon: Send,
      show: DfmStore.hasPermission(activeUser, 'courrier.sortant.creer'),
    },
    {
      title: 'Mes Affectations',
      href: '/affectations',
      icon: CheckSquare,
      show: !isDirection && !isSecurityAdmin,
      badge: unreadForMenu('/affectations'),
    },
    { title: 'Recherche', href: '/recherche', icon: Search, show: !isDirection && !isSecurityAdmin },
    { title: 'Archives', href: '/archives', icon: Archive, show: !isSecurityAdmin && (isDirectrice || !isDirection) },
    {
      title: 'Administration',
      href: '/administration',
      icon: ShieldAlert,
      show: !isDirectrice && DfmStore.hasPermission(activeUser, 'utilisateur.lire'),
      badge: unreadForMenu('/administration'),
    },
    {
      title: 'Configuration',
      href: '/configuration',
      icon: Sliders,
      show: !isDirectrice && (
        DfmStore.hasPermission(activeUser, 'type_courrier.gerer') ||
        DfmStore.hasPermission(activeUser, 'workflow.gerer') ||
        DfmStore.hasPermission(activeUser, 'parametre.gerer')
      ),
    },
    { title: 'Profil & Paramètres', href: '/parametres/profil', icon: UserCheck2, show: true },
  ];

  const secretaryMenuOrder: Record<string, number> = {
    '/': 0,
    '/courriers-entrants/nouveau': 1,
    '/courriers-sortants/nouveau': 2,
    '/courriers-entrants': 3,
    '/courriers-sortants': 4,
    '/suivi-courriers': 5,
    '/recherche': 6,
    '/archives': 7,
    '/parametres/profil': 99,
  };
  const treatmentUnitMenuOrder: Record<string, number> = {
    '/': 0,
    '/affectations': 1,
    '/echeances': 2,
    '/courriers-entrants': 3,
    '/recherche': 4,
    '/archives': 5,
    '/parametres/profil': 99,
  };
  const isTreatmentUnit = activeUser.roleCode === 'CHEF_UNITE' || activeUser.roleCode === 'AGENT_TRAITEMENT';
  const visibleNavItems = (isAdministrationRole ? administrationNavItems : navItems)
    .filter((item) => item.show)
    .sort((first, second) => {
      const order = activeUser.roleCode === 'SECRETAIRE_COURRIER'
        ? secretaryMenuOrder
        : isTreatmentUnit
          ? treatmentUnitMenuOrder
          : null;
      return order ? (order[first.href] ?? 50) - (order[second.href] ?? 50) : 0;
    });

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0B1F3A] text-slate-100 border-r border-blue-950 shadow-2xs transition-all duration-300 w-full font-sans">
      {/* Brand & Logo Header (Light styling, NO black background) */}
      <div className={`h-16 flex items-center justify-between border-b border-white/10 shrink-0 ${collapsed ? 'px-3' : 'px-4'}`}>
        <div className="flex items-center space-x-2.5 overflow-hidden">
          {orgConfig.logoUrl ? (
            /* The organization logo can be a user-provided data or blob URL. */
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={orgConfig.logoUrl}
              alt="Logo Organisme"
              className="sidebar-brand-mark w-8 h-8 rounded-xl object-contain shrink-0 border border-white/20 bg-white"
            />
          ) : (
            <div className="sidebar-brand-mark w-8 h-8 rounded-xl bg-white/10 border border-white/15 text-blue-200 flex items-center justify-center font-extrabold text-xs shrink-0 shadow-2xs">
              <Building2 className="w-4 h-4 text-blue-200" />
            </div>
          )}
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="font-extrabold text-xs tracking-tight text-white truncate" title={orgConfig.name}>
                {orgConfig.name}
              </span>
              <span className="text-[10px] text-blue-200/70 font-medium truncate" title={orgConfig.subtitle}>
                {orgConfig.subtitle}
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden md:flex p-1 rounded-lg text-blue-200/70 hover:text-white hover:bg-white/10 transition-colors"
          title={collapsed ? "Déployer le menu" : "Réduire le menu"}
          aria-label={collapsed ? "Déployer le menu" : "Réduire le menu"}
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Single Continuous Navigation List */}
      <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
        {visibleNavItems.map((item, index) => {
          const isActive = isNavigationItemActive(navigatingTo ?? pathname, item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch
              onClick={onCloseMobile}
              style={{ animationDelay: `${Math.min(index * 35, 280)}ms` }}
              className={`sidebar-nav-item flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs transition-all group relative overflow-hidden ${
                isActive
                  ? 'sidebar-nav-item-active dfm-accent-bg text-white font-bold shadow-2xs'
                  : 'text-blue-50/85 hover:text-white hover:bg-white/10 font-medium'
              } ${collapsed ? 'justify-center px-0' : ''}`}
            >
              <Icon className={`w-4 h-4 shrink-0 transition-colors ${isActive ? 'text-white' : 'text-blue-200/70 group-hover:text-white'}`} />

              {!collapsed && (
                <span className="truncate flex-1">{item.title}</span>
              )}

              {!collapsed && item.badge && item.badge > 0 && (
                <span className="min-w-5 rounded-full dfm-accent-bg px-1.5 py-0.5 text-center text-[10px] font-bold text-white">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}

              {collapsed && (
                <div className="absolute left-full ml-3 flex items-center gap-2 px-3 py-1.5 bg-slate-900 text-white text-xs rounded-lg shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap font-medium">
                  {item.title}
                  {item.badge && item.badge > 0 && (
                    <span className="rounded-full bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold">{item.badge > 99 ? '99+' : item.badge}</span>
                  )}
                </div>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (Compact width w-60) */}
      <aside
        className={`hidden md:block h-screen sticky top-0 shrink-0 transition-all duration-300 z-30 ${
          collapsed ? 'w-[90px]' : 'w-60'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="sidebar-mobile-overlay fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={onCloseMobile} />
          <div id="mobile-navigation" className="sidebar-mobile-drawer relative w-60 h-full bg-[#0B1F3A] z-10">
            <button
              type="button"
              onClick={onCloseMobile}
              className="absolute right-2 top-2 z-20 rounded-lg p-2 text-blue-100 hover:bg-white/10 hover:text-white"
              aria-label="Fermer le menu"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
