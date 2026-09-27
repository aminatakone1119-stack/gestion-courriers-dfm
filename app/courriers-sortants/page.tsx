'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  getCourierById,
  listOutgoingCourierItems,
  dispatchOutgoingCourier,
  updateOutgoingCourier,
  submitCourierToReview,
} from '@/lib/courier-client';
import { useCurrentUser } from '@/contexts/AuthContext';
import { useDfmDataRefresh } from '@/hooks/use-dfm-data-refresh';
import { can } from '@/lib/authorization/can';
import type { Courier, CourierListItem, CourierStatus, PriorityLevel } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { showError } from '@/lib/ui-feedback';
import { getCourierDisplayStatus } from '@/lib/courier-display-status';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { Send, FilePlus, X, AlertCircle, Edit2, Save, Truck, Printer, Eye, Search } from 'lucide-react';

export default function CourriersSortantsPage() {
  const activeUser = useCurrentUser();
  const [outgoingCouriers, setOutgoingCouriers] = useState<CourierListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const [status, setStatus] = useState<CourierStatus | 'ALL'>('ALL');
  const [priority, setPriority] = useState<PriorityLevel | 'ALL'>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<20 | 30 | 50>(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCourier, setEditingCourier] = useState<Courier | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [recipient, setRecipient] = useState('');
  const [subject, setSubject] = useState('');
  const [documentDate, setDocumentDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [dispatchId, setDispatchId] = useState<string | null>(null);
  const [detailLoadingId, setDetailLoadingId] = useState<string | null>(null);
  const requestRef = useRef(0);

  const refresh = useCallback(() => {
    const requestId = ++requestRef.current;
    setLoading(true);
    setLoadError(null);
    void listOutgoingCourierItems({ page, pageSize, search: debouncedSearch || undefined, status, priority, dateFrom: dateFrom || undefined, dateTo: dateTo || undefined })
      .then((result) => {
        if (requestId !== requestRef.current) return;
        setOutgoingCouriers(result.items);
        setTotal(result.total);
        setTotalPages(result.totalPages);
      })
      .catch((err: unknown) => {
        if (requestId !== requestRef.current) return;
        setLoadError(err instanceof Error ? err.message : 'Impossible de charger les courriers sortants.');
      })
      .finally(() => {
        if (requestId === requestRef.current) setLoading(false);
      });
  }, [dateFrom, dateTo, debouncedSearch, page, pageSize, priority, status]);

  useDfmDataRefresh(refresh, [refresh]);
  useEffect(() => setPage(1), [dateFrom, dateTo, debouncedSearch, pageSize, priority, status]);

  const canCreate = can(activeUser, 'courrier.sortant.creer');
  const canDispatch = can(activeUser, 'courrier.sortant.expedier');
  const contextualStatusLabel = (status: Courier['status']) =>
    getCourierDisplayStatus({ courier: { status }, role: activeUser.roleCode });

  const handleOpenModal = async (courierToEdit: CourierListItem) => {
    setDetailLoadingId(courierToEdit.id);
    setFormError(null);
    try {
      const detail = await getCourierById(courierToEdit.id);
      if (!detail) throw new Error('Courrier introuvable.');
      setEditingCourier(detail);
      setRecipient(detail.recipientExternal || '');
      setSubject(detail.subject);
      setDocumentDate(detail.documentDate || new Date().toISOString().slice(0, 10));
      setDescription(detail.description || '');
      setShowEditModal(true);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Impossible de charger le courrier.');
    } finally {
      setDetailLoadingId(null);
    }
  };

  const handleSaveOutgoing = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (recipient.trim().length < 3) {
      setFormError('Le destinataire externe doit comporter au moins 3 caractères.');
      return;
    }
    if (subject.trim().length < 5) {
      setFormError("L'objet de la réponse doit comporter au moins 5 caractères.");
      return;
    }

    setSubmitting(true);
    try {
      if (!editingCourier) return;
      await updateOutgoingCourier(editingCourier.id, {
        recipientExternal: recipient.trim(),
        subject: subject.trim(),
        documentDate,
        description: description.trim(),
      });
      refresh();
      setShowEditModal(false);
      setEditingCourier(null);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Échec');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDispatch = async () => {
    if (!dispatchId) return;
    try {
      await submitCourierToReview(dispatchId);
      refresh();
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'Échec expédition');
    } finally {
      setDispatchId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10 animate-fade-in font-sans">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs">
        <div>
          <div className="flex items-center space-x-2 text-[rgb(79,70,229)] text-xs font-semibold">
            <Send className="w-4 h-4 text-[rgb(79,70,229)]" />
            <span>Registre Officiel de la DFM</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight mt-1">
            Gestion des Courriers & Réponses Sortants
          </h1>
          <p className="text-slate-500 text-xs mt-0.5 font-normal">
            Numérotation sortante, enregistrement et transmission contrôlée.
          </p>
        </div>

        {canCreate && (
          <Link
            href="/courriers-sortants/nouveau"
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white font-bold text-xs shadow-2xs transition-all shrink-0"
          >
            <FilePlus className="w-4 h-4" />
            <span>Créer un Courrier Sortant</span>
          </Link>
        )}
      </div>

      {loadError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          Le registre n’a pas pu être chargé : {loadError}
        </div>
      )}

      <div className="flex flex-col flex-wrap gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher par numéro, destinataire ou objet…" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none focus:border-indigo-500" />
        </div>
        <select value={status} onChange={(event) => setStatus(event.target.value as CourierStatus | 'ALL')} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold">
          <option value="ALL">Tous les statuts</option>
          <option value="ENREGISTRE">Enregistrés</option>
          <option value="A_EXAMINER">À examiner</option>
          <option value="EN_ATTENTE_SIGNATURE">En attente de signature</option>
          <option value="PRET_EXPEDITION">Prêts à expédier</option>
          <option value="TERMINE">Terminés</option>
          <option value="ARCHIVE">Archivés</option>
        </select>
        <select value={priority} onChange={(event) => setPriority(event.target.value as PriorityLevel | 'ALL')} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"><option value="ALL">Toutes priorités</option><option value="NORMALE">Normale</option><option value="URGENTE">Urgente</option><option value="TRES_URGENTE">Très urgente</option></select>
        <input aria-label="Date de début" type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
        <input aria-label="Date de fin" type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
        <table className="min-w-[760px] w-full text-left text-xs table-fixed">
          <thead className="bg-slate-50 text-slate-600 font-semibold text-[10px] uppercase tracking-wider border-b border-slate-100">
            <tr>
              <th className="p-3.5 pl-4 w-44">N° Sortant</th>
              <th className="p-3.5 w-48">Destinataire</th>
              <th className="p-3.5">Objet</th>
              <th className="p-3.5 pr-8 w-40">Statut</th>
              <th className="p-3.5 pl-4 text-right pr-4 w-32">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {loading && outgoingCouriers.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-400">
                  <div className="mx-auto h-4 w-48 animate-pulse rounded bg-slate-200" />
                </td>
              </tr>
            ) : outgoingCouriers.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-400">
                  Aucun courrier sortant enregistré pour le moment.
                </td>
              </tr>
            ) : (
              outgoingCouriers.map((c) => {
                const editable = c.status === 'ENREGISTRE';
                const readyToDispatch = c.status === 'PRET_EXPEDITION';
                return (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="p-3.5 pl-4 font-mono font-bold text-slate-900 truncate">
                      {c.internalNumber}
                    </td>
                    <td
                      className="p-3.5 text-slate-800 font-semibold truncate"
                      title={c.recipientExternal || ''}
                    >
                      {c.recipientExternal || '—'}
                    </td>
                    <td className="p-3.5 text-slate-700 font-normal truncate" title={c.subject}>
                      {c.subject}
                    </td>
                    <td className="p-3.5 pr-8">
                      <StatusBadge status={c.status} size="sm" label={contextualStatusLabel(c.status)} />
                    </td>
                    <td className="p-3.5 pl-4 text-right pr-4 space-x-1">
                      <a
                        href={`/impression/${c.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 text-slate-500 hover:text-[rgb(79,70,229)] transition-colors rounded-lg hover:bg-slate-100 inline-flex"
                        title="Imprimer la fiche officielle"
                      >
                        <Printer className="w-4 h-4" />
                      </a>
                      <Link
                        href={`/courriers-sortants/${c.id}`}
                        className="p-1.5 text-slate-500 hover:text-[rgb(79,70,229)] transition-colors rounded-lg hover:bg-slate-100 inline-flex"
                        title="Voir le détail du courrier"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      {editable && (
                        <button
                          type="button"
                          onClick={() => void handleOpenModal(c)}
                          className="p-1.5 text-slate-400 hover:text-[rgb(79,70,229)] transition-colors rounded-lg hover:bg-slate-100 inline-flex"
                          title="Modifier"
                        >
                          <Edit2 className={`w-4 h-4 ${detailLoadingId === c.id ? 'animate-pulse' : ''}`} />
                        </button>
                      )}
                      {editable && canDispatch && (
                        <button
                          type="button"
                          onClick={() => setDispatchId(c.id)}
                          className="p-1.5 text-emerald-600 hover:bg-emerald-50 transition-colors rounded-lg inline-flex"
                          title="Transmettre à la directrice"
                        >
                          <Truck className="w-4 h-4" />
                        </button>
                      )}
                      {readyToDispatch && canDispatch && (
                        <button
                          type="button"
                          onClick={() => void dispatchOutgoingCourier(c.id).then(refresh).catch((error: unknown) => showError(error instanceof Error ? error.message : 'Expédition impossible'))}
                          className="p-1.5 text-emerald-600 hover:bg-emerald-50 transition-colors rounded-lg inline-flex"
                          title="Expédier au destinataire"
                        >
                          <Truck className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        </div>
        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
          <span className="text-slate-500">{loading && outgoingCouriers.length > 0 ? 'Actualisation…' : `${total} courrier${total !== 1 ? 's' : ''}`}</span>
          <div className="flex items-center gap-2">
            <label className="text-slate-500">Lignes
              <select value={pageSize} onChange={(event) => setPageSize(Number(event.target.value) as 20 | 30 | 50)} className="ml-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5"><option value={20}>20</option><option value={30}>30</option><option value={50}>50</option></select>
            </label>
            <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-lg border px-3 py-1.5 font-semibold disabled:opacity-40">Précédent</button>
            <span className="min-w-20 text-center text-slate-600">{totalPages === 0 ? 0 : page} / {totalPages}</span>
            <button type="button" disabled={page >= totalPages || loading} onClick={() => setPage((value) => value + 1)} className="rounded-lg border px-3 py-1.5 font-semibold disabled:opacity-40">Suivant</button>
          </div>
        </div>
      </div>

      {showEditModal && editingCourier && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <form
            onSubmit={handleSaveOutgoing}
            className="bg-white rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl text-xs border border-slate-200"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <Send className="w-4 h-4 text-[rgb(79,70,229)]" />
                <span>
                  Modifier le Courrier Sortant
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-bold text-slate-800">Numéro d&apos;ordre</label>
                <input disabled value={editingCourier.internalNumber} className="w-full p-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-500" />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-800">Date *</label>
                <input type="date" required value={documentDate} onChange={(e) => setDocumentDate(e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-800">Destinataire *</label>
              <input
                type="text"
                required
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="Ex: Recteur USJPB"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-800">Objet *</label>
              <textarea
                required
                rows={3}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Objet exact de la lettre sortante…"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-800">Description</label>
              <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Décrivez le courrier sortant…" className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
            </div>

            <div className="flex items-center justify-end space-x-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 font-semibold hover:bg-slate-50"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 bg-[rgb(79,70,229)] hover:bg-[#4338CA] disabled:opacity-60 text-white rounded-xl font-bold shadow-2xs transition-all flex items-center space-x-1.5"
              >
                <Save className="w-4 h-4" />
                <span>
                  {submitting ? 'Enregistrement…' : 'Mettre à jour'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(dispatchId)}
        title="Transmettre à la directrice"
        message="Confirmez la transmission de ce courrier sortant à la directrice pour examen et signature."
        confirmText="Transmettre à la directrice"
        cancelText="Annuler"
        type="info"
        onConfirm={() => void handleConfirmDispatch()}
        onCancel={() => setDispatchId(null)}
      />
    </div>
  );
}
