'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DfmStore, OrgConfig } from '@/lib/mock-store';
import { Courier } from '@/lib/types';
import { roleLabel } from '@/lib/role-labels';
import { useAuth, useCurrentUser } from '@/contexts/AuthContext';
import { DFM_DATA_CHANGED_EVENT } from '@/lib/notify-bus';
import {
  LayoutDashboard,
  Inbox,
  FileCheck,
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
  Bell,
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
  const { authEnabled, sessionUser, signOut } = useAuth();
  const [allCouriers, setAllCouriers] = useState<Courier[]>([]);
  const [orgConfig, setOrgConfig] = useState<OrgConfig>(DfmStore.getOrgConfig());

  useEffect(() => {
    const refresh = () => {
      setAllCouriers(DfmStore.getCouriers());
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

  const handleLogout = () => {
    if (authEnabled && sessionUser) {
      void signOut();
      return;
    }
    DfmStore.logout();
  };

  const pendingReviewCount = allCouriers.filter(c => c.status === 'A_EXAMINER').length;
  const pendingUnitCount = allCouriers.filter(c => c.status === 'IMPUTE' || c.status === 'EN_TRAITEMENT').length;

  // Single continuous menu items list without section delimiters
  const navItems = [
    { title: 'Tableau de bord', href: '/', icon: LayoutDashboard, show: true },
    {
      title: 'Enregistrer courrier',
      href: '/courriers-entrants/nouveau',
      icon: FilePlus,
      show: DfmStore.hasPermission(activeUser, 'courrier.entrant.creer'),
    },
    { title: 'Courriers Entrants', href: '/courriers-entrants', icon: Inbox, show: true },
    {
      title: 'À Examiner (Direction)',
      href: '/a-examiner',
      icon: FileCheck,
      badge: pendingReviewCount > 0 ? pendingReviewCount : undefined,
      show: DfmStore.hasPermission(activeUser, 'courrier.examiner'),
    },
    {
      title: 'Mes Affectations',
      href: '/affectations',
      icon: CheckSquare,
      badge: pendingUnitCount > 0 ? pendingUnitCount : undefined,
      show: true,
    },
    { title: 'Courriers Sortants', href: '/courriers-sortants', icon: Send, show: true },
    { title: 'Recherche', href: '/recherche', icon: Search, show: true },
    { title: 'Échéances', href: '/echeances', icon: Clock, show: true },
    { title: 'Archives', href: '/archives', icon: Archive, show: true },
    { title: 'Notifications', href: '/notifications', icon: Bell, show: true },
    {
      title: 'Administration',
      href: '/administration',
      icon: ShieldAlert,
      show: DfmStore.hasPermission(activeUser, 'utilisateur.lire'),
    },
    {
      title: 'Configuration',
      href: '/configuration',
      icon: Sliders,
      show:
        DfmStore.hasPermission(activeUser, 'type_courrier.gerer') ||
        DfmStore.hasPermission(activeUser, 'workflow.gerer') ||
        DfmStore.hasPermission(activeUser, 'dashboard.organisation.lire'),
    },
    { title: 'Mon Profil', href: '/parametres/profil', icon: UserCheck2, show: true },
  ];

  const visibleNavItems = navItems.filter(i => i.show);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white text-slate-700 border-r border-slate-200/90 shadow-2xs transition-all duration-300 w-full font-sans">
      {/* Brand & Logo Header (Light styling, NO black background) */}
      <div className={`h-16 flex items-center justify-between px-4 border-b border-slate-100 shrink-0 ${collapsed ? 'justify-center' : ''}`}>
        <div className="flex items-center space-x-2.5 overflow-hidden">
          {orgConfig.logoUrl ? (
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
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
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

              {item.badge !== undefined && !collapsed && (
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-[rgb(79,70,229)] border border-indigo-100'
                }`}>
                  {item.badge}
                </span>
              )}

              {collapsed && (
                <div className="absolute left-full ml-3 px-3 py-1.5 bg-slate-900 text-white text-xs rounded-lg shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap font-medium">
                  {item.title}
                </div>
              )}
            </Link>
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
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
              title="Se déconnecter"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={handleLogout}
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
          collapsed ? 'w-[110px]' : 'w-60'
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
