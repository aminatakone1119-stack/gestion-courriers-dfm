'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth, useCurrentUser } from '@/contexts/AuthContext';
import { Menu, Search, User, LogOut, ChevronDown } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface HeaderProps {
  onToggleMenu: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleMenu }) => {
  const activeUser = useCurrentUser();
  const { signOut } = useAuth();
  const router = useRouter();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/courriers-entrants?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleLogout = async () => {
    setShowProfileMenu(false);
    await signOut();
  };

  return (
    <header className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-700 h-16 flex items-center justify-between px-4 sm:px-6 shrink-0 font-sans">
      <div className="flex items-center space-x-4 flex-1 min-w-0">
        <button
          type="button"
          onClick={onToggleMenu}
          className="p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
          aria-label="Afficher ou réduire le menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {activeUser.roleCode !== 'ADMIN_SECURITE' && <form onSubmit={handleSearchSubmit} className="relative w-full max-w-sm hidden sm:block">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un courrier (N° interne, expéditeur…)"
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)] focus:bg-white transition-all"
          />
        </form>}
      </div>

      <div className="flex items-center space-x-3 shrink-0">
        {activeUser && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center space-x-2.5 p-1.5 rounded-xl hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-all cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 dfm-accent-text flex items-center justify-center font-extrabold text-xs">
                {activeUser.fullName === activeUser.email ? '…' : activeUser.fullName.charAt(0)}
              </div>
              <div className="hidden lg:flex flex-col text-left text-xs">
                {activeUser.fullName !== activeUser.email && <span className="font-bold text-slate-900 leading-tight max-w-[160px] truncate">{activeUser.fullName}</span>}
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden lg:block" />
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 py-2 z-50 shadow-lg animate-fade-in text-xs">
                <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/50">
                  <p className="text-xs font-bold text-slate-900 truncate">{activeUser.fullName}</p>
                  <p className="text-[11px] text-slate-500 truncate">{activeUser.email}</p>
                </div>

                <div className="py-1">
                  <Link
                    href="/parametres/profil"
                    onClick={() => setShowProfileMenu(false)}
                    className="flex items-center px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[rgb(79,70,229)] transition-colors"
                  >
                    <User className="w-4 h-4 mr-2.5 text-slate-400" />
                    <span>Profil & Paramètres</span>
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="w-full flex items-center px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 border-t border-slate-100 transition-colors"
                >
                  <LogOut className="w-4 h-4 mr-2.5 text-red-500" />
                  <span>Se déconnecter</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
