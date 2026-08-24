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
import { Archive, Download, Eye, FileText, Search, X } from 'lucide-react';

export default function ArchivesPage() {
  const user = useCurrentUser();
  const [rows, setRows] = useState<Courier[]>([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedCourier, setSelectedCourier] = useState<Courier | null>(null);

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
                <th className="p-3 text-right">Actions</th>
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
                  <td className="p-3 font-mono text-slate-500">
                    {(c.closedAt || '').slice(0, 10) || '—'}
                  </td>
                  <td className="p-3">
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setSelectedCourier(c)} className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50">
                        <Eye className="h-3.5 w-3.5" /> Voir l’intégralité
                      </button>
                      {canArchive && c.status === 'TERMINE' && (
                        <button type="button" onClick={() => void handleArchive(c)} className="rounded-lg bg-[rgb(79,70,229)] px-2.5 py-1.5 text-[11px] font-bold text-white">
                          Archiver
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selectedCourier && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onMouseDown={() => setSelectedCourier(null)}>
          <div role="dialog" aria-modal="true" aria-label={`Archive ${selectedCourier.internalNumber}`} onMouseDown={(event) => event.stopPropagation()} className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white/95 p-5 backdrop-blur">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">Dossier archivé complet</p>
                <h2 className="mt-1 font-mono text-lg font-extrabold text-slate-900">{selectedCourier.internalNumber}</h2>
                <div className="mt-2 flex flex-wrap gap-2"><StatusBadge status={selectedCourier.status} size="sm" /><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600">{selectedCourier.direction}</span></div>
              </div>
              <button type="button" onClick={() => setSelectedCourier(null)} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100" aria-label="Fermer"><X className="h-5 w-5" /></button>
            </div>

            <div className="space-y-5 p-5 text-xs">
              <section className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  ['Type de courrier', selectedCourier.courierType],
                  ['Expéditeur', selectedCourier.sender],
                  ['Destinataire', selectedCourier.recipientExternal || '—'],
                  ['Référence externe', selectedCourier.externalReference || '—'],
                  ['Date du courrier', selectedCourier.documentDate || '—'],
                  ['Date de réception', selectedCourier.receptionDate || '—'],
                  ['Échéance', selectedCourier.deadline || '—'],
                  ['Clôture', (selectedCourier.closedAt || '').slice(0, 10) || '—'],
                  ['Confidentialité', selectedCourier.confidentiality],
                ].map(([label, value]) => <div key={label}><p className="text-[10px] font-bold uppercase text-slate-400">{label}</p><p className="mt-1 font-semibold text-slate-800 break-words">{value}</p></div>)}
              </section>

              <section className="rounded-2xl border border-slate-200 p-4"><h3 className="font-bold text-slate-900">Objet du courrier</h3><p className="mt-2 whitespace-pre-wrap leading-relaxed text-slate-700">{selectedCourier.subject}</p>{selectedCourier.description && <><h3 className="mt-4 font-bold text-slate-900">Contenu ou observations</h3><p className="mt-2 whitespace-pre-wrap leading-relaxed text-slate-700">{selectedCourier.description}</p></>}</section>

              <section className="rounded-2xl border border-slate-200 p-4"><h3 className="font-bold text-slate-900">Décisions ({selectedCourier.decisions.length})</h3><div className="mt-3 space-y-2">{selectedCourier.decisions.length === 0 ? <p className="text-slate-500">Aucune décision enregistrée.</p> : selectedCourier.decisions.map((decision) => <div key={decision.id} className="rounded-xl bg-slate-50 p-3"><div className="flex flex-wrap justify-between gap-2"><strong>{decision.decisionType.replaceAll('_', ' ')}</strong><span className="font-mono text-slate-500">{decision.createdAt.slice(0, 10)}</span></div>{decision.instructions.length > 0 && <p className="mt-2 text-slate-600">Consignes : {decision.instructions.join(', ')}</p>}{decision.observationDfm && <p className="mt-2 text-slate-600">{decision.observationDfm}</p>}{decision.rejectionReason && <p className="mt-2 text-red-700">Motif : {decision.rejectionReason}</p>}</div>)}</div></section>

              <section className="rounded-2xl border border-slate-200 p-4"><h3 className="font-bold text-slate-900">Traitements et affectations ({selectedCourier.assignments.length})</h3><div className="mt-3 space-y-2">{selectedCourier.assignments.length === 0 ? <p className="text-slate-500">Aucune affectation enregistrée.</p> : selectedCourier.assignments.map((assignment) => <div key={assignment.id} className="rounded-xl bg-slate-50 p-3"><div className="flex flex-wrap justify-between gap-2"><strong>{assignment.unitId}</strong><span className="font-bold text-slate-600">{assignment.status.replaceAll('_', ' ')}</span></div><p className="mt-1 text-slate-500">Affecté le {assignment.assignedAt.slice(0, 10)}{assignment.completedAt ? ` • Terminé le ${assignment.completedAt.slice(0, 10)}` : ''}</p>{assignment.notes && <p className="mt-2 text-slate-700">{assignment.notes}</p>}</div>)}</div></section>

              <section className="rounded-2xl border border-slate-200 p-4"><h3 className="flex items-center gap-2 font-bold text-slate-900"><FileText className="h-4 w-4 text-indigo-600" />Pièces jointes ({selectedCourier.documents.length})</h3><div className="mt-3 flex flex-wrap gap-2">{selectedCourier.documents.length === 0 ? <p className="text-slate-500">Aucune pièce jointe.</p> : selectedCourier.documents.map((document) => <a key={document.id} href={document.fileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 font-bold text-indigo-700 hover:bg-indigo-100"><Download className="h-3.5 w-3.5" />{document.title || document.fileName}</a>)}</div></section>

              <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4"><p className="text-[10px] font-bold uppercase text-slate-400">Dernière étape</p><p className="mt-1 font-semibold text-slate-800">{selectedCourier.currentStep}</p><p className="mt-2 text-slate-500">Créé le {selectedCourier.createdAt.slice(0, 10)} • Mis à jour le {selectedCourier.updatedAt.slice(0, 10)}</p></section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
