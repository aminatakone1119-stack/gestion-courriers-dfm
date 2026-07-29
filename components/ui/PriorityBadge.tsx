import React from 'react';
import { PriorityLevel } from '@/lib/types';
import { AlertTriangle, Zap, Check } from 'lucide-react';

interface PriorityBadgeProps {
  priority: PriorityLevel;
}

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({ priority }) => {
  switch (priority) {
    case 'TRES_URGENTE':
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-red-50 text-red-700 border border-red-200">
          <AlertTriangle className="w-3 h-3 text-red-600 shrink-0" />
          <span>Très Urgent</span>
        </span>
      );
    case 'URGENTE':
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
          <Zap className="w-3 h-3 text-amber-600 shrink-0" />
          <span>Urgent</span>
        </span>
      );
    case 'NORMALE':
    default:
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-lg text-[11px] font-medium bg-slate-50 text-slate-700 border border-slate-200">
          <Check className="w-3 h-3 text-slate-400 shrink-0" />
          <span>Normal</span>
        </span>
      );
  }
};
