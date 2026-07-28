'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DfmStore } from '@/lib/mock-store';
import { UserProfile } from '@/lib/types';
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
  const currentUser = DfmStore.getCurrentUser();
  const allCouriers = DfmStore.getCouriers();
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
      show: DfmStore.hasPermission(currentUser || DfmStore.getCurrentUser(), 'courrier.entrant.creer'),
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
      show: DfmStore.hasPermission(currentUser || DfmStore.getCurrentUser(), 'courrier.examiner'),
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
      show: currentUser?.roleCode === 'SUPER_ADMIN' || DfmStore.hasPermission(currentUser || DfmStore.getCurrentUser(), 'utilisateur.lire'),
    },
    {
      title: 'Configuration Workflows',
      href: '/configuration',
      icon: Sliders,
      show: currentUser?.roleCode === 'SUPER_ADMIN' || currentUser?.roleCode === 'DIRECTRICE',
    },
    {
      title: 'Profil & Signature',
      href: '/parametres/profil',
      icon: UserCheck2,
      show: true,
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#2F3A4C] text-slate-100 border-r border-[#3a475d] shadow-xl transition-all duration-300">
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-5 bg-[#252f3e] border-b border-[#3a475d] shrink-0">
        <div className="flex items-center space-x-3 overflow-hidden">
          <div className="w-8 h-8 rounded bg-gradient-to-tr from-[#6971B0] to-[#EC4887] flex items-center justify-center font-bold text-white shadow-sm shrink-0">
            <div className="w-3.5 h-3.5 border-2 border-white rounded-xs" />
          </div>
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-sm tracking-tight text-white truncate">DFM Courrier</span>
              <span className="text-[10px] text-pink-300 font-medium truncate">MTFPDS • République du Mali</span>
            </div>
          )}
        </div>

        <button
          onClick={onToggleCollapse}
          className="hidden md:flex p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-slate-700/60 transition-colors"
          title={collapsed ? "Déployer la barre" : "Réduire la barre"}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* User Context Summary */}
      {currentUser && !collapsed && (
        <div className="px-3.5 py-3 mx-4 my-3 bg-[#222a36] border border-[#3a475d] rounded-xl flex items-center space-x-3 shrink-0">
          <div className="w-8 h-8 rounded-full bg-[#6971B0] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
            {currentUser.fullName.charAt(0)}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-semibold text-slate-200 truncate">{currentUser.fullName}</span>
            <span className="text-[10px] text-pink-300 font-mono font-bold truncate">{currentUser.roleCode}</span>
          </div>
        </div>
      )}

      {/* Section Header */}
      {!collapsed && (
        <div className="px-5 pt-2 pb-1 text-[10px] font-bold text-pink-200/60 uppercase tracking-widest shrink-0">
          Menu Principal
        </div>
      )}

      {/* Nav List */}
      <nav className="flex-1 px-3 py-1 space-y-1 overflow-y-auto">
        {navItems.filter(item => item.show).map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all group relative ${
                isActive
                  ? 'bg-[#6971B0] text-white font-bold shadow-md border-l-4 border-[#EC4887]'
                  : 'text-slate-300 hover:text-white hover:bg-[#3a475d]/80'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-300 group-hover:text-white'}`} />
              
              {!collapsed && (
                <span className="truncate flex-1">{item.title}</span>
              )}

              {item.badge !== undefined && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${item.badgeColor}`}>
                  {item.badge}
                </span>
              )}

              {collapsed && (
                <div className="absolute left-full ml-2 px-2.5 py-1 bg-[#2F3A4C] text-white text-xs rounded-md shadow-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap border border-slate-700">
                  {item.title}
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer Progress & Info */}
      <div className="p-4 border-t border-[#3a475d] bg-[#222a36] text-[11px] text-slate-300 shrink-0">
        {!collapsed ? (
          <div className="bg-[#2F3A4C] rounded-xl p-3 border border-[#3a475d]">
            <p className="text-[10px] uppercase font-bold text-pink-300 tracking-wider mb-1">DFM - MTFPDS</p>
            <div className="w-full bg-[#1e2531] h-1.5 rounded-full overflow-hidden">
              <div className="bg-[#EC4887] h-1.5 rounded-full w-full" />
            </div>
            <p className="text-[10px] text-slate-300 mt-2 flex items-center justify-between font-medium">
              <span>Sécurité RLS & Audit</span>
              <span className="text-[#5AA5E4] font-mono font-bold">v1.0.4</span>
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
