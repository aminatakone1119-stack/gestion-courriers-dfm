'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { DfmStore, OrgConfig } from '@/lib/mock-store';
import { roleLabel } from '@/lib/role-labels';
import { useAuth, useCurrentUser } from '@/contexts/AuthContext';
import { useNotifications } from '@/contexts/NotificationContext';
import { DFM_DATA_CHANGED_EVENT } from '@/lib/notify-bus';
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
  LogOut,
  Building2,
  Search,
  Clock,
  Archive
} from 'lucide-react';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const pathname = usePathname();
  const activeUser = useCurrentUser();
  const { signOut } = useAuth();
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

  // Single continuous menu items list without section delimiters
  const navItems = [
    { title: 'Tableau de bord', href: '/', icon: LayoutDashboard, show: true },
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
      show: isDirection || activeUser.roleCode !== 'SECRETAIRE_COURRIER',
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
      title: 'Enregistrer courrier',
      href: '/courriers-entrants/nouveau',
      icon: FilePlus,
      show: DfmStore.hasPermission(activeUser, 'courrier.entrant.creer'),
    },
    {
      title: 'Mes Affectations',
      href: '/affectations',
      icon: CheckSquare,
      show: !isDirection,
      badge: unreadForMenu('/affectations'),
    },
    { title: 'Recherche', href: '/recherche', icon: Search, show: !isDirection },
    { title: 'Archives', href: '/archives', icon: Archive, show: isDirectrice || !isDirection },
    {
      title: 'Administration',
      href: '/administration',
      icon: ShieldAlert,
      show: DfmStore.hasPermission(activeUser, 'utilisateur.lire'),
      badge: unreadForMenu('/administration'),
    },
    {
      title: 'Configuration',
      href: '/configuration',
      icon: Sliders,
      show: (
        DfmStore.hasPermission(activeUser, 'type_courrier.gerer') ||
        DfmStore.hasPermission(activeUser, 'workflow.gerer') ||
        DfmStore.hasPermission(activeUser, 'dashboard.organisation.lire')
      ),
    },
    { title: 'Mon Profil', href: '/parametres/profil', icon: UserCheck2, show: true },
  ];

  const secretaryMenuOrder: Record<string, number> = {
    '/': 0,
    '/courriers-entrants/nouveau': 1,
    '/courriers-entrants': 2,
    '/courriers-sortants': 3,
    '/suivi-courriers': 4,
    '/recherche': 5,
    '/archives': 6,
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
  const visibleNavItems = navItems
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
    <div className="flex flex-col h-full bg-white text-slate-700 border-r border-slate-200/90 shadow-2xs transition-all duration-300 w-full font-sans">
      {/* Brand & Logo Header (Light styling, NO black background) */}
      <div className={`h-16 flex items-center justify-between px-4 border-b border-slate-100 shrink-0 ${collapsed ? 'justify-center' : ''}`}>
        <div className="flex items-center space-x-2.5 overflow-hidden">
          {orgConfig.logoUrl ? (
            /* The organization logo can be a user-provided data or blob URL. */
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={orgConfig.logoUrl}
              alt="Logo Organisme"
              className="w-8 h-8 rounded-xl object-contain shrink-0 border border-slate-200"
            />
          ) : (
            <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 text-[rgb(79,70,229)] flex items-center justify-center font-extrabold text-xs shrink-0 shadow-2xs">
              <Building2 className="w-4 h-4 text-[rgb(79,70,229)]" />
            </div>
          )}
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="font-extrabold text-xs tracking-tight text-slate-900 truncate" title={orgConfig.name}>
                {orgConfig.name}
              </span>
              <span className="text-[10px] text-slate-400 font-medium truncate" title={orgConfig.subtitle}>
                {orgConfig.subtitle}
              </span>
            </div>
          )}
        </div>

        <button
          onClick={onToggleCollapse}
          className="hidden md:flex p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          title={collapsed ? "Déployer le menu" : "Réduire le menu"}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Single Continuous Navigation List */}
      <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
        {visibleNavItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <a
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs transition-all group relative ${
                isActive
                  ? 'bg-[rgb(79,70,229)] text-white font-bold shadow-2xs'
                  : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100/80 font-medium'
              } ${collapsed ? 'justify-center px-0' : ''}`}
            >
              <Icon className={`w-4 h-4 shrink-0 transition-colors ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-700'}`} />

              {!collapsed && (
                <span className="truncate flex-1">{item.title}</span>
              )}

              {!collapsed && item.badge && item.badge > 0 && (
                <span className="min-w-5 rounded-full bg-brand-600 px-1.5 py-0.5 text-center text-[10px] font-bold text-white">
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
            </a>
          );
        })}
      </nav>

      {/* Clean User Profile & Logout Footer (Light Background, NO black boxes) */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/50 text-xs shrink-0">
        {!collapsed ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 text-[rgb(79,70,229)] font-extrabold flex items-center justify-center text-xs shrink-0">
                {activeUser.fullName.charAt(0)}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-slate-900 text-xs truncate">{activeUser.fullName}</span>
              </div>
            </div>

            <button
                type="button"
                onClick={() => void signOut()}
                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                title="Se déconnecter"
              >
                <LogOut className="w-4 h-4" />
              </button>
          </div>
        ) : (
          <button
              type="button"
              onClick={() => void signOut()}
              className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center mx-auto text-slate-500 hover:text-red-600 transition-colors"
              title="Se Déconnecter"
            >
              <LogOut className="w-4 h-4" />
            </button>
        )}
      </div>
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
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={onCloseMobile} />
          <div className="relative w-60 h-full bg-white z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
