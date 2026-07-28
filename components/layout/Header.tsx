'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { DfmStore } from '@/lib/mock-store';
import { UserProfile } from '@/lib/types';
import { Menu, Search, Bell, ShieldCheck, User, LogOut, ChevronDown, Check } from 'lucide-react';

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileMenu }) => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [auditLogsCount, setAuditLogsCount] = useState<number>(0);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentUser(DfmStore.getCurrentUser());
      setAuditLogsCount(DfmStore.getAuditLogs().length);
    }, 0);

    const handleStorageChange = () => {
      setCurrentUser(DfmStore.getCurrentUser());
      setAuditLogsCount(DfmStore.getAuditLogs().length);
    };

    window.addEventListener('storage', handleStorageChange);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const activeUser = currentUser || DfmStore.getInitialUser();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/courriers-entrants?search=${encodeURIComponent(searchQuery.trim())}`;
    }
  };

  return (
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-xs h-16 flex items-center justify-between px-4 sm:px-6 shrink-0">
      {/* Left section: Mobile menu button & Global search */}
      <div className="flex items-center space-x-4 flex-1 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="md:hidden p-2 rounded-xl text-[#2F3A4C] hover:bg-slate-100 transition-colors"
          aria-label="Ouvrir le menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Global Search Bar */}
        <form onSubmit={handleSearchSubmit} className="relative w-full max-w-sm hidden sm:block">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un courrier (N° interne, expéditeur...)"
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-xs text-[#2F3A4C] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6971B0]/30 focus:border-[#6971B0] focus:bg-white transition-all"
          />
        </form>
      </div>

      {/* Right section: Notifications & Active Profile */}
      <div className="flex items-center space-x-3 shrink-0">
        {/* Audit Log Notification Indicator */}
        <Link
          href="/administration"
          className="relative p-2 text-slate-600 hover:text-[#2F3A4C] hover:bg-slate-100 rounded-xl cursor-pointer transition-colors"
          title={`${auditLogsCount} événements enregistrés au journal d'audit`}
        >
          <Bell className="w-4 h-4" />
          {auditLogsCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#EC4887]"></span>
          )}
        </Link>

        {/* User Profile Badge & Quick Menu */}
        {activeUser && (
          <div className="relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center space-x-2.5 p-1.5 rounded-xl hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-all"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#1E293B] via-[#6971B0] to-[#EC4887] text-white flex items-center justify-center font-extrabold text-xs shadow-xs">
                {activeUser.fullName.charAt(0)}
              </div>
              <div className="hidden lg:flex flex-col text-left text-xs">
                <span className="font-bold text-[#2F3A4C] leading-tight max-w-[160px] truncate">
                  {activeUser.fullName}
                </span>
                <span className="text-[10px] text-slate-500 font-medium">
                  {activeUser.roleCode}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden lg:block" />
            </button>

            {/* Dropdown Menu */}
            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 animate-fade-in">
                <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/50">
                  <p className="text-xs font-bold text-[#2F3A4C]">{activeUser.fullName}</p>
                  <p className="text-[11px] text-slate-500 truncate">{activeUser.email}</p>
                  <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 bg-[#F6E6EF] text-[#EC4887] text-[10px] font-bold rounded-md">
                    <ShieldCheck className="w-3 h-3" />
                    <span>{activeUser.roleCode}</span>
                  </div>
                </div>

                <div className="py-1">
                  <Link
                    href="/parametres/profil"
                    onClick={() => setShowProfileMenu(false)}
                    className="flex items-center px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#6971B0] transition-colors"
                  >
                    <User className="w-4 h-4 mr-2.5 text-slate-400" />
                    <span>Mon Profil & Signature</span>
                  </Link>

                  <Link
                    href="/administration"
                    onClick={() => setShowProfileMenu(false)}
                    className="flex items-center px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#6971B0] transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4 mr-2.5 text-slate-400" />
                    <span>Sécurité & Rôles RBAC</span>
                  </Link>
                </div>

                <div className="border-t border-slate-100 pt-2 mt-1 px-4 py-2 bg-slate-50/50 rounded-b-2xl">
                  <p className="text-[10px] text-slate-400 font-medium mb-1">Changer de rôle test :</p>
                  <Link
                    href="/parametres/profil"
                    onClick={() => setShowProfileMenu(false)}
                    className="text-[11px] text-[#EC4887] hover:underline font-bold block"
                  >
                    Gérer le compte dans Profil &rarr;
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
