import React from 'react';
import { CourierStatus } from '@/lib/types';
import { useCurrentUser } from '@/contexts/AuthContext';
import { getCourierDisplayStatus } from '@/lib/courier-display-status';

interface StatusBadgeProps {
  status: CourierStatus;
  size?: 'sm' | 'md';
  label?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md', label }) => {
  const user = useCurrentUser();
  const getStyle = () => {
    switch (status) {
      case 'BROUILLON':
        return 'bg-gray-100 text-gray-700 border-gray-300';
      case 'ENREGISTRE':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'A_EXAMINER':
        return 'bg-purple-100 text-purple-800 border-purple-300 font-semibold animate-pulse';
      case 'IMPUTE':
        return 'bg-amber-50 text-amber-800 border-amber-300';
      case 'EN_TRAITEMENT':
        return 'bg-sky-100 text-sky-800 border-sky-300';
      case 'RETOUR_SECRETARIAT':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'EN_ATTENTE_SIGNATURE':
        return 'bg-pink-100 text-pink-800 border-pink-300';
      case 'PRET_EXPEDITION':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'TRANSMIS_UNITES':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      case 'TERMINE':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'REJETE':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'ARCHIVE':
        return 'bg-slate-200 text-slate-700 border-slate-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getLabel = () => {
    switch (status) {
      case 'BROUILLON': return 'Brouillon';
      case 'ENREGISTRE': return 'Enregistré';
      case 'A_EXAMINER': return 'À Examiner';
      case 'IMPUTE': return 'Imputé';
      case 'EN_TRAITEMENT': return 'En Traitement';
      case 'RETOUR_SECRETARIAT': return 'Retour Secrétariat';
      case 'EN_ATTENTE_SIGNATURE': return 'Signature requise';
      case 'PRET_EXPEDITION': return 'Prêt à expédier';
      case 'TRANSMIS_UNITES': return 'Transmis aux unités';
      case 'TERMINE': return 'Terminé';
      case 'REJETE': return 'Rejeté';
      case 'ARCHIVE': return 'Archivé';
      default: return status;
    }
  };

  const px = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';

  return (
    <span className={`inline-flex items-center rounded-full border ${px} font-medium tracking-wide whitespace-nowrap shadow-xs ${getStyle()}`}>
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-75"></span>
      {label ?? getCourierDisplayStatus({ courier: { status }, role: user.roleCode }) ?? getLabel()}
    </span>
  );
};
