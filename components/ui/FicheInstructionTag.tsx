import React from 'react';
import { FICHE_INSTRUCTIONS } from '@/lib/constants';
import { FicheInstructionCode } from '@/lib/types';

interface FicheInstructionTagProps {
  code: FicheInstructionCode;
}

export const FicheInstructionTag: React.FC<FicheInstructionTagProps> = ({ code }) => {
  const item = FICHE_INSTRUCTIONS.find(i => i.code === code);
  const label = item ? item.label : code;

  let colorStyle = 'bg-slate-100 text-slate-800 border-slate-300';
  if (item) {
    switch (item.category) {
      case 'PRIORITE':
        colorStyle = 'bg-red-50 text-red-700 border-red-300 font-bold';
        break;
      case 'TASK':
        colorStyle = 'bg-indigo-50 text-indigo-700 border-indigo-200';
        break;
      case 'REMINDER':
        colorStyle = 'bg-amber-50 text-amber-800 border-amber-300';
        break;
      case 'INFORMATION':
        colorStyle = 'bg-blue-50 text-blue-700 border-blue-200';
        break;
      case 'CLOSURE':
        colorStyle = 'bg-emerald-50 text-emerald-800 border-emerald-300';
        break;
    }
  }

  return (
    <span className={`inline-flex items-center px-2 py-1 rounded text-xs border font-medium whitespace-nowrap mr-1.5 mb-1.5 ${colorStyle}`}>
      📌 {label}
    </span>
  );
};
