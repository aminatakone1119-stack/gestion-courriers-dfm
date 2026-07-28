'use client';

import React from 'react';
import Link from 'next/link';
import { Courier } from '@/lib/types';
import { PriorityBadge } from '@/components/ui/PriorityBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Calendar, Building2, ArrowRight, FileText, Tag, Clock } from 'lucide-react';

interface CourierCardProps {
  courier: Courier;
  actionUrl?: string;
  actionLabel?: string;
}

export const CourierCard: React.FC<CourierCardProps> = ({
  courier,
  actionUrl = `/a-examiner/${courier.id}`,
  actionLabel = 'Examiner le dossier',
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-[#6971B0]/40 transition-all p-5 flex flex-col justify-between space-y-4 group">
      {/* Top Bar: Internal Number & Badges */}
      <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex flex-col">
          <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-slate-400">N° Interne</span>
          <span className="font-mono text-xs font-bold text-[#2F3A4C] bg-slate-100/80 px-2.5 py-1 rounded-lg border border-slate-200/60 inline-block mt-0.5">
            {courier.internalNumber}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <PriorityBadge priority={courier.priority} />
          <StatusBadge status={courier.status} />
        </div>
      </div>

      {/* Main Info: Sender & Subject */}
      <div className="space-y-3 flex-1">
        <div>
          <div className="flex items-center space-x-1.5 text-[11px] text-slate-400 font-semibold mb-0.5">
            <Building2 className="w-3.5 h-3.5 text-[#6971B0]" />
            <span>EXPÉDITEUR</span>
          </div>
          <p className="text-xs font-bold text-[#2F3A4C] leading-snug line-clamp-1">
            {courier.sender}
          </p>
        </div>

        <div>
          <div className="flex items-center space-x-1.5 text-[11px] text-slate-400 font-semibold mb-0.5">
            <FileText className="w-3.5 h-3.5 text-[#EC4887]" />
            <span>OBJET DU COURRIER</span>
          </div>
          <p className="text-xs text-slate-700 font-medium leading-relaxed bg-slate-50/80 p-2.5 rounded-xl border border-slate-100 line-clamp-2 group-hover:bg-white transition-colors">
            {courier.subject}
          </p>
        </div>
      </div>

      {/* Metadata Row */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
        <div className="flex items-center space-x-1 text-slate-500">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <span>Reçu le {courier.receptionDate}</span>
        </div>
        <div className="flex items-center space-x-1 text-[#EC4887] font-bold">
          <Tag className="w-3 h-3" />
          <span>{courier.courierType}</span>
        </div>
      </div>

      {/* Action Button */}
      <Link
        href={actionUrl}
        className="w-full py-2.5 px-4 bg-gradient-to-r from-[#1E293B] to-[#6971B0] hover:from-[#2F3A4C] hover:to-[#EC4887] text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center space-x-2 group-hover:shadow-md"
      >
        <span>{actionLabel}</span>
        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
      </Link>
    </div>
  );
};
