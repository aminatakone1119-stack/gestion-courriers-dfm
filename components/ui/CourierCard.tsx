'use client';

import React from 'react';
import Link from 'next/link';
import { Courier } from '@/lib/types';
import { PriorityBadge } from '@/components/ui/PriorityBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Calendar, Building2, ArrowRight, FileText, Tag } from 'lucide-react';

interface CourierCardProps {
  courier: Courier;
  actionUrl?: string;
  actionLabel?: string;
}

export const CourierCard: React.FC<CourierCardProps> = ({
  courier,
  actionUrl = `/a-examiner/${courier.id}`,
  actionLabel = 'Examiner le Dossier',
}) => {
  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-[rgb(79,70,229)]/40 transition-all p-5 flex flex-col justify-between space-y-4 group w-full min-w-0 overflow-hidden font-sans">
      {/* Top Bar: Internal Number & Badges */}
      <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 min-w-0">
        <div className="flex flex-col min-w-0 flex-1">
          <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-slate-400">N° Interne</span>
          <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100/80 px-2 py-1 rounded-lg border border-slate-200/60 inline-block mt-0.5 break-all max-w-full truncate">
            {courier.internalNumber}
          </span>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <PriorityBadge priority={courier.priority} />
          <StatusBadge status={courier.status} size="sm" />
        </div>
      </div>

      {/* Main Info: Sender & Subject */}
      <div className="space-y-3 flex-1 min-w-0">
        <div className="min-w-0">
          <div className="flex items-center space-x-1.5 text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">
            <Building2 className="w-3.5 h-3.5 text-[rgb(79,70,229)] shrink-0" />
            <span>EXPÉDITEUR</span>
          </div>
          <p className="text-xs font-bold text-slate-900 leading-snug break-words line-clamp-2" title={courier.sender}>
            {courier.sender}
          </p>
        </div>

        <div className="min-w-0">
          <div className="flex items-center space-x-1.5 text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">
            <FileText className="w-3.5 h-3.5 text-[rgb(79,70,229)] shrink-0" />
            <span>OBJET DU COURRIER</span>
          </div>
          <p className="text-xs text-slate-700 font-normal leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100 break-words line-clamp-3 group-hover:bg-white transition-colors" title={courier.subject}>
            {courier.subject}
          </p>
        </div>
      </div>

      {/* Metadata Row */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium min-w-0">
        <div className="flex items-center space-x-1 text-slate-500 truncate">
          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="truncate">Reçu le {courier.receptionDate}</span>
        </div>
        <div className="flex items-center space-x-1 text-[rgb(79,70,229)] font-bold shrink-0 ml-2">
          <Tag className="w-3 h-3 shrink-0" />
          <span className="truncate">{courier.courierType}</span>
        </div>
      </div>

      {/* Action Button */}
      <Link
        href={actionUrl}
        className="w-full py-2.5 px-4 bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white font-bold text-xs rounded-xl shadow-2xs transition-all flex items-center justify-center space-x-2 shrink-0 cursor-pointer"
      >
        <span>{actionLabel}</span>
        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
      </Link>
    </div>
  );
};
