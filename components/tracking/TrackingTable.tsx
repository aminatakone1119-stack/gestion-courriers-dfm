'use client';

import Link from 'next/link';
import { ArrowRight, CalendarClock } from 'lucide-react';
import type { CourierTrackingListItem } from '@/lib/courier-tracking';
import { getCourierDisplayStatus } from '@/lib/courier-display-status';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PriorityBadge } from '@/components/ui/PriorityBadge';

const relativeDeadline = (item: CourierTrackingListItem) => {
  if (!item.deadline) return 'Sans échéance';
  if (item.daysLate > 0) return `Retard de ${item.daysLate} jour${item.daysLate > 1 ? 's' : ''}`;
  const today = new Date().toISOString().slice(0, 10);
  const days = Math.ceil((new Date(`${item.deadline}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 86_400_000);
  return days === 0 ? 'Aujourd’hui' : days === 1 ? 'Demain' : `Dans ${days} jours`;
};

const fullHref = (item: CourierTrackingListItem) => item.direction === 'SORTANT'
  ? `/courriers-sortants/${item.id}`
  : item.status === 'A_EXAMINER' ? `/a-examiner/${item.id}` : `/affectations?courrier=${item.id}`;

export function TrackingTable({ items, role }: { items: CourierTrackingListItem[]; role: string }) {
  return <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
    <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-xs">
      <thead className="border-b bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><tr><th className="p-3">Courrier</th><th className="p-3">Objet / correspondant</th><th className="p-3">Statut</th><th className="p-3">Responsable actuel</th><th className="p-3">Échéance</th><th className="p-3">Dernière activité</th><th className="p-3 text-right">Action</th></tr></thead>
      <tbody className="divide-y divide-slate-100">{items.map((item) => <tr key={item.id} className="hover:bg-slate-50/70">
        <td className="p-3"><p className="font-mono font-bold text-indigo-700">{item.internalNumber}</p><p className="mt-1 text-[10px] text-slate-400">{item.direction === 'ENTRANT' ? 'Entrant' : 'Sortant'}</p></td>
        <td className="max-w-xs p-3"><p className="truncate font-bold text-slate-900" title={item.subject}>{item.subject}</p><p className="mt-1 truncate text-[11px] text-slate-500">{item.direction === 'ENTRANT' ? item.sender : item.recipient || 'Destinataire non renseigné'}</p></td>
        <td className="p-3"><StatusBadge status={item.status} size="sm" label={getCourierDisplayStatus({ courier: item, role, assignment: { status: item.assignmentStatus, unitLabel: item.currentUnitLabel } })}/><div className="mt-1"><PriorityBadge priority={item.priority}/></div></td>
        <td className="p-3"><p className="font-semibold text-slate-800">{item.currentResponsibility}</p><p className="mt-1 max-w-48 truncate text-[10px] text-slate-500">{item.currentStage}</p></td>
        <td className={`p-3 font-bold ${item.daysLate > 0 ? 'text-red-600' : 'text-slate-600'}`}><span className="inline-flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5"/>{relativeDeadline(item)}</span></td>
        <td className="p-3 text-[11px] text-slate-500">{new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(item.lastActivityAt))}</td>
        <td className="p-3 text-right"><Link href={fullHref(item)} className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 px-2.5 py-1.5 font-bold text-indigo-700 hover:bg-indigo-50">Ouvrir <ArrowRight className="h-3.5 w-3.5"/></Link></td>
      </tr>)}</tbody>
    </table></div>
  </div>;
}
