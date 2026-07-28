import React from 'react';
import { PriorityLevel } from '@/lib/types';

interface PriorityBadgeProps {
  priority: PriorityLevel;
}

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({ priority }) => {
  switch (priority) {
    case 'TRES_URGENTE':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-xs text-xs font-bold bg-red-600 text-white shadow-xs">
          🚨 Très Urgent
        </span>
      );
    case 'URGENTE':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-xs text-xs font-semibold bg-amber-500 text-white shadow-xs">
          ⚡ Urgent
        </span>
      );
    case 'NORMALE':
    default:
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-xs text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
          Normal
        </span>
      );
  }
};
