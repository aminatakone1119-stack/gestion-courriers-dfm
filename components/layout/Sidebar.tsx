'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DfmStore } from '@/lib/mock-store';
import { Courier, UserProfile } from '@/lib/types';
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
  Building2,
  BookOpen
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
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [allCouriers, setAllCouriers] = useState<Courier[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentUser(DfmStore.getCurrentUser());
      setAllCouriers(DfmStore.getCouriers());
    }, 0);

    const handleStorageChange = () => {
      setCurrentUser(DfmStore.getCurrentUser());
      setAllCouriers(DfmStore.getCouriers());
    };

    window.addEventListener('storage', handleStorageChange);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [pathname]);

  const activeUser = currentUser || DfmStore.getInitialUser();
  const pendingReviewCount = allCouriers.filter(c => c.status === 'A_EXAMINER').length;
  const pendingUnitCount = allCouriers.filter(c => c.status === 'IMPUTE' || c.status === 'EN_TRAITEMENT').length;

  const navItems = [
    {
      title: 'Tableau de bord',
      href: '/',
      icon: LayoutDashboard,
      show: true,
    },
    {
      title: 'Enregistrer un courrier',
      href: '/courriers-entrants/nouveau',
      icon: FilePlus,
      show: DfmStore.hasPermission(activeUser, 'courrier.entrant.creer'),
    },
    {
      title: 'Courriers Entrants',
      href: '/courriers-entrants',
      icon: Inbox,
      show: true,
    },
    {
      title: 'À Examiner (Direction)',
      href: '/a-examiner',
      icon: FileCheck,
      badge: pendingReviewCount > 0 ? pendingReviewCount : undefined,
      badgeColor: 'bg-pink-500 text-white',
      show: DfmStore.hasPermission(activeUser, 'courrier.examiner'),
    },
    {
      title: 'Mes Affectations (Unités)',
      href: '/affectations',
      icon: CheckSquare,
      badge: pendingUnitCount > 0 ? pendingUnitCount : undefined,
      badgeColor: 'bg-amber-500 text-white',
      show: true,
    },
    {
      title: 'Courriers Sortants',
      href: '/courriers-sortants',
      icon: Send,
      show: true,
    },
    {
      title: 'Administration accès & RBAC',
      href: '/administration',
      icon: ShieldAlert,
      show: activeUser.roleCode === 'SUPER_ADMIN' || DfmStore.hasPermission(activeUser, 'utilisateur.lire'),
    },
    {
      title: 'Configuration Workflows',
      href: '/configuration',
      icon: Sliders,
      show: activeUser.roleCode === 'SUPER_ADMIN' || activeUser.roleCode === 'DIRECTRICE',
    },
    {
      title: 'Profil & Signature',
      href: '/parametres/profil',
      icon: UserCheck2,
      show: true,
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#1E293B] text-slate-100 border-r border-slate-700/80 shadow-2xl transition-all duration-300">
      {/* Brand Header */}
      <div className={`h-16 flex items-center justify-between px-4 bg-[#0F172A] border-b border-slate-700/80 shrink-0 ${collapsed ? 'justify-center' : ''}`}>
        <div className="flex items-center space-x-3 overflow-hidden">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#EC4887] to-[#6971B0] flex items-center justify-center font-bold text-white shadow-md shrink-0">
            <span className="text-xs font-mono font-extrabold tracking-tight">DFM</span>
          </div>
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="font-extrabold text-sm tracking-tight text-white truncate">DFM Courrier</span>
              <span className="text-[10px] text-pink-300/90 font-medium truncate">MTFPDS • République du Mali</span>
            </div>
          )}
        </div>

        <button
          onClick={onToggleCollapse}
          className="hidden md:flex p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          title={collapsed ? "Déployer le menu" : "Réduire le menu"}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* User Context Summary */}
      {currentUser && !collapsed && (
        <div className="px-3.5 py-2.5 mx-3 my-3 bg-[#0F172A]/70 border border-slate-700/70 rounded-xl flex items-center space-x-3 shrink-0">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6971B0] to-[#EC4887] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
            {currentUser.fullName.charAt(0)}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-bold text-slate-100 truncate">{currentUser.fullName}</span>
            <span className="text-[10px] text-pink-400 font-mono font-extrabold truncate">{currentUser.roleCode}</span>
          </div>
        </div>
      )}

      {/* Section Header */}
      {!collapsed && (
        <div className="px-4 pt-2 pb-1 text-[10px] font-extrabold text-slate-400 uppercase tracking-widest shrink-0">
          Navigation
        </div>
      )}

      {/* Nav List */}
      <nav className="flex-1 px-2.5 py-1 space-y-1.5 overflow-y-auto">
        {navItems.filter(item => item.show).map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all group relative ${
                isActive
                  ? 'bg-gradient-to-r from-[#6971B0] to-[#5AA5E4] text-white font-bold shadow-lg shadow-indigo-900/30 border-l-4 border-[#EC4887]'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80 hover:border-l-2 hover:border-[#EC4887]/60'
              } ${collapsed ? 'justify-center px-0' : ''}`}
            >
              <Icon className={`w-4 h-4 shrink-0 transition-colors ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-[#EC4887]'}`} />
              
              {!collapsed && (
                <span className="truncate flex-1">{item.title}</span>
              )}

              {item.badge !== undefined && !collapsed && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${item.badgeColor}`}>
                  {item.badge}
                </span>
              )}

              {collapsed && (
                <div className="absolute left-full ml-3 px-3 py-1.5 bg-[#0F172A] text-white text-xs rounded-lg shadow-2xl opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap border border-slate-700 font-medium">
                  {item.title}
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer Progress & Info */}
      <div className="p-3 border-t border-slate-700/80 bg-[#0F172A] text-[11px] text-slate-300 shrink-0">
        {!collapsed ? (
          <div className="bg-[#1E293B] rounded-xl p-3 border border-slate-700/80">
            <p className="text-[10px] uppercase font-bold text-pink-400 tracking-wider mb-1">DFM - MTFPDS</p>
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div className="bg-gradient-to-r from-[#EC4887] to-[#5AA5E4] h-1.5 rounded-full w-full" />
            </div>
            <p className="text-[10px] text-slate-400 mt-2 flex items-center justify-between font-medium">
              <span>Sécurité RLS & Audit</span>
              <span className="text-[#5AA5E4] font-mono font-bold">v1.1.0</span>
            </p>
          </div>
        ) : (
          <BookOpen className="w-4 h-4 mx-auto text-slate-400" />
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:block h-screen sticky top-0 shrink-0 transition-all duration-300 z-30 ${
          collapsed ? 'w-20' : 'w-72'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={onCloseMobile} />
          <div className="relative w-72 h-full bg-[#2F3A4C] z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
