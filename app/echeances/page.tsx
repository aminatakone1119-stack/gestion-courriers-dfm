'use client';

import React, { useCallback, useState } from 'react';
import Link from 'next/link';
import { searchCouriersAction } from '@/app/actions/pilotage';
import { useDfmDataRefresh } from '@/hooks/use-dfm-data-refresh';
import type { Courier } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PriorityBadge } from '@/components/ui/PriorityBadge';
import { useCurrentUser } from '@/contexts/AuthContext';
import { AlertTriangle, ArrowRight, Clock } from 'lucide-react';

export default function EcheancesPage() {
  const currentUser = useCurrentUser();
  const [rows, setRows] = useState<Courier[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setLoading(true);
    void searchCouriersAction({ overdueOnly: true, direction: 'ENTRANT' })
      .then((res) => setRows(res.ok ? res.data : []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);

  useDfmDataRefresh(refresh);

  const today = new Date().toISOString().slice(0, 10);
  const treatmentHref = (courier: Courier) => {
    const hasOwnAssignment = courier.assignments.some((assignment) =>
      !['TERMINEE', 'REJETEE_ERREUR'].includes(assignment.status) && (
        assignment.assignedUserId === currentUser.id ||
        assignment.unitId === currentUser.unitId ||
        (currentUser.roleCode === 'SECRETAIRE_COURRIER' && assignment.unitId === 'SECRETARIAT_PARTICULIER')
      )
    );
    if (hasOwnAssignment) return `/affectations?courrier=${courier.id}`;
    if (courier.status === 'A_EXAMINER') return `/a-examiner/${courier.id}`;
    if (courier.direction === 'SORTANT') return `/courriers-sortants/${courier.id}`;
    return '/courriers-entrants';
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10 animate-fade-in">
      <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center gap-2 text-amber-700 text-xs font-semibold">
          <Clock className="w-4 h-4" />
          <span>Pilotage des délais</span>
        </div>
        <h1 className="text-xl font-bold text-slate-900 mt-1">Échéances & retards</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Courriers ouverts dont la date limite est dépassée ({today}).
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-xs text-slate-400">Chargement…</p>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <AlertTriangle className="w-8 h-8 text-emerald-500 mx-auto" />
            <p className="text-sm font-semibold text-slate-800">Aucun retard détecté</p>
          </div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="bg-amber-50 text-[10px] uppercase text-amber-900 border-b border-amber-100">
              <tr>
                <th className="p-3">N°</th>
                <th className="p-3">Objet</th>
                <th className="p-3">Échéance</th>
                <th className="p-3">Statut</th>
                <th className="p-3">Priorité</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((c) => (
                <tr key={c.id} className="hover:bg-amber-50/40">
                  <td className="p-3 font-mono font-bold">
                    <Link href={`/a-examiner/${c.id}`} className="text-[rgb(79,70,229)] hover:underline">
                      {c.internalNumber}
                    </Link>
                  </td>
                  <td className="p-3 truncate max-w-sm">{c.subject}</td>
                  <td className="p-3 font-mono text-red-700 font-bold">{c.deadline}</td>
                  <td className="p-3">
                    <StatusBadge status={c.status} size="sm" />
                  </td>
                  <td className="p-3">
                    <PriorityBadge priority={c.priority} />
                  </td>
                  <td className="p-3 text-right">
                    <Link href={treatmentHref(c)} className="inline-flex items-center gap-1.5 rounded-xl bg-[rgb(79,70,229)] px-3 py-2 font-bold text-white transition-colors hover:bg-[#4338CA]">
                      Traiter <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
