'use client';

import React, { useCallback, useState } from 'react';
import { archiveCourierAction, searchCouriersAction } from '@/app/actions/pilotage';
import { useDfmDataRefresh } from '@/hooks/use-dfm-data-refresh';
import { useCurrentUser } from '@/contexts/AuthContext';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { DfmStore } from '@/lib/mock-store';
import { can } from '@/lib/authorization/can';
import type { Courier } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Archive, Search } from 'lucide-react';

export default function ArchivesPage() {
  const user = useCurrentUser();
  const [rows, setRows] = useState<Courier[]>([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setLoading(true);
    if (!isSupabaseDataMode()) {
      const localRows = DfmStore.getCouriers().filter(
        (courier) =>
          (courier.status === 'ARCHIVE' || courier.status === 'TERMINE' || courier.status === 'REJETE') &&
          (!q || [courier.internalNumber, courier.sender, courier.subject].join(' ').toLowerCase().includes(q.toLowerCase()))
      );
      setRows(localRows);
      setLoading(false);
      return;
    }
    void searchCouriersAction({ archivedOnly: true, q: q || undefined })
      .then((res) => setRows(res.ok ? res.data : []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [q]);

  useDfmDataRefresh(refresh, [q]);

  const isDirectrice = user.roleCode === 'DIRECTRICE';
  const visibleRows = isDirectrice
    ? rows.filter((courier) => courier.decisions.some((decision) => decision.reviewedBy === user.id))
    : rows;
  const canArchive = can(user, 'courrier.classer_directement');

  const handleArchive = async (courier: Courier) => {
    if (!confirm(`Archiver ${courier.internalNumber} ?`)) return;
    if (!isSupabaseDataMode()) {
      DfmStore.archiveCourier(courier.id);
      refresh();
      return;
    }
    const result = await archiveCourierAction(courier.id);
    if (!result.ok) alert(result.error);
    refresh();
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10 animate-fade-in">
      <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[rgb(79,70,229)] text-xs font-semibold">
            <Archive className="w-4 h-4" />
            <span>Conservation</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Archives</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Dossiers terminés, rejetés ou archivés.
          </p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filtrer les archives…"
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={refresh}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
        >
          Filtrer
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-xs text-slate-400">Chargement…</p>
        ) : visibleRows.length === 0 ? (
          <p className="p-8 text-center text-xs text-slate-400">Aucune archive.</p>
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-[10px] uppercase text-slate-600 border-b">
              <tr>
                <th className="p-3">N°</th>
                <th className="p-3">Direction</th>
                <th className="p-3">Objet</th>
                <th className="p-3">Statut</th>
                <th className="p-3">Clôture</th>
                {canArchive && <th className="p-3">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleRows.map((c) => (
                <tr key={c.id}>
                  <td className="p-3 font-mono font-bold">{c.internalNumber}</td>
                  <td className="p-3">{c.direction}</td>
                  <td className="p-3 truncate max-w-sm">{c.subject}</td>
                  <td className="p-3">
                    <StatusBadge status={c.status} size="sm" />
                  </td>
                  {canArchive && (
                    <td className="p-3">
                      {c.status === 'TERMINE' && (
                        <button type="button" onClick={() => void handleArchive(c)} className="rounded-lg bg-[rgb(79,70,229)] px-2.5 py-1.5 text-[11px] font-bold text-white">
                          Archiver
                        </button>
                      )}
                    </td>
                  )}
                  <td className="p-3 font-mono text-slate-500">
                    {(c.closedAt || '').slice(0, 10) || '—'}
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
