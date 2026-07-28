'use client';

import React, { useEffect, useState } from 'react';
import { MOCK_USERS } from '@/lib/constants';
import { DfmStore } from '@/lib/mock-store';
import { UserProfile } from '@/lib/types';
import { UserCheck, Shield } from 'lucide-react';

interface RoleSwitcherProps {
  onUserChanged?: (user: UserProfile) => void;
}

export const RoleSwitcher: React.FC<RoleSwitcherProps> = ({ onUserChanged }) => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => DfmStore.getCurrentUser());

  const handleSelectUser = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const userId = e.target.value;
    const updated = DfmStore.setCurrentUser(userId);
    setCurrentUser(updated);
    if (onUserChanged) onUserChanged(updated);
    // Reload page to refresh context cleanly across views
    window.location.reload();
  };

  if (!currentUser) return null;

  return (
    <div className="flex items-center space-x-2 bg-slate-900 text-white px-3 py-1.5 rounded-md border border-slate-700 text-xs shadow-xs">
      <Shield className="w-3.5 h-3.5 text-indigo-400" />
      <span className="font-medium text-slate-300 hidden sm:inline">Rôle actif :</span>
      <select
        value={currentUser.id}
        onChange={handleSelectUser}
        className="bg-slate-800 text-white border border-slate-700 rounded px-2 py-0.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-xs cursor-pointer font-medium"
      >
        {MOCK_USERS.map(u => (
          <option key={u.id} value={u.id}>
            {u.fullName} ({u.roleCode})
          </option>
        ))}
      </select>
    </div>
  );
};
