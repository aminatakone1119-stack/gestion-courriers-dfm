'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { searchCouriersAction, type CourierSearchFilters } from '@/app/actions/pilotage';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { listIncomingCouriers, listOutgoingCouriers } from '@/lib/courier-client';
import type { Courier, CourierStatus, PriorityLevel } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PriorityBadge } from '@/components/ui/PriorityBadge';
import { Search, Filter, Download } from 'lucide-react';

function exportCsv(rows: Courier[]) {
  const header = [
    'direction',
    'internalNumber',
    'status',
    'priority',
    'sender',
    'recipient',
    'subject',
    'receptionDate',
    'deadline',
  ];
  const lines = [
    header.join(';'),
    ...rows.map((c) =>
      [
        c.direction,
        c.internalNumber,
        c.status,
        c.priority,
        JSON.stringify(c.sender),
        JSON.stringify(c.recipientExternal ?? ''),
        JSON.stringify(c.subject),
        c.receptionDate,
        c.deadline ?? '',
      ].join(';')
    ),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `dfm-recherche-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function RecherchePage() {
  const [filters, setFilters] = useState<CourierSearchFilters>({
    q: '',
    direction: 'ALL',
    status: 'ALL',
    priority: 'ALL',
  });
  const [results, setResults] = useState<Courier[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSearch = async () => {
    setLoading(true);
    setError(null);
    try {
      if (!isSupabaseDataMode()) {
        const [inc, out] = await Promise.all([listIncomingCouriers(), listOutgoingCouriers()]);
        const all = [...inc, ...out];
        const q = (filters.q ?? '').trim().toLowerCase();
        setResults(
          all.filter((c) => {
            if (filters.direction && filters.direction !== 'ALL' && c.direction !== filters.direction)
              return false;
            if (filters.status && filters.status !== 'ALL' && c.status !== filters.status) return false;
            if (filters.priority && filters.priority !== 'ALL' && c.priority !== filters.priority)
              return false;
            if (!q) return true;
            return [c.internalNumber, c.sender, c.subject, c.externalReference ?? '']
              .join(' ')
              .toLowerCase()
              .includes(q);
          })
        );
        return;
      }
      const res = await searchCouriersAction(filters);
      if (!res.ok) throw new Error(res.error);
      setResults(res.data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erreur recherche');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10 animate-fade-in">
      <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[rgb(79,70,229)] text-xs font-semibold">
            <Search className="w-4 h-4" />
            <span>Pilotage</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Recherche multicritère</h1>
          <p className="text-xs text-slate-500 mt-0.5">Entrants et sortants, filtres et export CSV.</p>
        </div>
        <button
          type="button"
          onClick={() => exportCsv(results)}
          disabled={results.length === 0}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold disabled:opacity-50"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs space-y-4 text-xs">
        <div className="flex items-center gap-2 font-bold text-slate-800">
          <Filter className="w-4 h-4 text-[rgb(79,70,229)]" /> Critères
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3">
          <input
            value={filters.q ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
            placeholder="N°, objet, expéditeur…"
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 md:col-span-2"
          />
          <select
            value={filters.direction ?? 'ALL'}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                direction: e.target.value as CourierSearchFilters['direction'],
              }))
            }
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50"
          >
            <option value="ALL">Toutes directions</option>
            <option value="ENTRANT">Entrants</option>
            <option value="SORTANT">Sortants</option>
          </select>
          <select
            value={filters.status ?? 'ALL'}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                status: e.target.value as CourierStatus | 'ALL',
              }))
            }
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50"
          >
            <option value="ALL">Tous statuts</option>
            {[
              'BROUILLON',
              'ENREGISTRE',
              'A_EXAMINER',
              'IMPUTE',
              'EN_TRAITEMENT',
              'RETOUR_SECRETARIAT',
              'TERMINE',
              'REJETE',
              'ARCHIVE',
            ].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={filters.priority ?? 'ALL'}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                priority: e.target.value as PriorityLevel | 'ALL',
              }))
            }
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50"
          >
            <option value="ALL">Toutes priorités</option>
            <option value="NORMALE">Normale</option>
            <option value="URGENTE">Urgente</option>
            <option value="TRES_URGENTE">Très urgente</option>
          </select>
          <input
            type="date"
            value={filters.dateFrom ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value || undefined }))}
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50"
          />
          <input
            type="date"
            value={filters.dateTo ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value || undefined }))}
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50"
          />
          <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50">
            <input
              type="checkbox"
              checked={Boolean(filters.overdueOnly)}
              onChange={(e) => setFilters((f) => ({ ...f, overdueOnly: e.target.checked }))}
            />
            En retard seulement
          </label>
          <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50">
            <input
              type="checkbox"
              checked={Boolean(filters.linkedOnly)}
              onChange={(e) => setFilters((f) => ({ ...f, linkedOnly: e.target.checked }))}
            />
            Liés entrant↔sortant
          </label>
        </div>
        <button
          type="button"
          onClick={() => void runSearch()}
          disabled={loading}
          className="px-4 py-2.5 rounded-xl bg-[rgb(79,70,229)] text-white font-bold disabled:opacity-60"
        >
          {loading ? 'Recherche…' : 'Lancer la recherche'}
        </button>
        {error && <p className="text-red-600">{error}</p>}
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-[10px] uppercase text-slate-600 border-b">
            <tr>
              <th className="p-3">N°</th>
              <th className="p-3">Dir.</th>
              <th className="p-3">Objet</th>
              <th className="p-3">Statut</th>
              <th className="p-3">Priorité</th>
              <th className="p-3">Échéance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {results.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  Aucun résultat — lancez une recherche.
                </td>
              </tr>
            ) : (
              results.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="p-3 font-mono font-bold">
                    <Link
                      href={
                        c.direction === 'SORTANT'
                          ? '/courriers-sortants'
                          : c.status === 'A_EXAMINER'
                            ? `/a-examiner/${c.id}`
                            : '/courriers-entrants'
                      }
                      className="text-[rgb(79,70,229)] hover:underline"
                    >
                      {c.internalNumber}
                    </Link>
                  </td>
                  <td className="p-3">{c.direction}</td>
                  <td className="p-3 truncate max-w-xs" title={c.subject}>
                    {c.subject}
                  </td>
                  <td className="p-3">
                    <StatusBadge status={c.status} size="sm" />
                  </td>
                  <td className="p-3">
                    <PriorityBadge priority={c.priority} />
                  </td>
                  <td className="p-3 font-mono text-slate-600">{c.deadline || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
