'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { deleteIncomingCourier, getCourierById, listIncomingCourierItems, submitCourierToReview, updateIncomingCourier } from '@/lib/courier-client';
import { toCourierListItem, type Courier, type CourierListItem, type PriorityLevel } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FicheInstructionTag } from '@/components/ui/FicheInstructionTag';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useCurrentUser } from '@/contexts/AuthContext';
import { useDfmDataRefresh } from '@/hooks/use-dfm-data-refresh';
import { can } from '@/lib/authorization/can';
import { showError } from '@/lib/ui-feedback';
import { getCourierDisplayStatus } from '@/lib/courier-display-status';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import {
  Inbox,
  FilePlus,
  Search,
  Filter,
  FileText,
  Send,
  Eye,
  Clock,
  Pencil, Trash2,
  X
} from 'lucide-react';

export default function CourriersEntrantsPage() {
  const activeUser = useCurrentUser();
  const [couriers, setCouriers] = useState<CourierListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebouncedValue(searchTerm);
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [priority, setPriority] = useState<PriorityLevel | 'ALL'>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<20 | 30 | 50>(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [selectedCourier, setSelectedCourier] = useState<Courier | null>(null);
  const [detailLoadingId, setDetailLoadingId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editSender, setEditSender] = useState('');
  const [editSubject, setEditSubject] = useState('');
  const [editReference, setEditReference] = useState('');

  // Confirm Modal State
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [pendingCourierId, setPendingCourierId] = useState<string | null>(null);
  const [deleteCourierId, setDeleteCourierId] = useState<string | null>(null);
  const requestRef = useRef(0);

  const refresh = useCallback(() => {
    const requestId = ++requestRef.current;
    setLoading(true);
    setLoadError(null);
    void listIncomingCourierItems({
      page,
      pageSize,
      search: debouncedSearch || undefined,
      status: selectedStatus as Courier['status'] | 'ALL',
      priority,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    })
      .then((result) => {
        if (requestId !== requestRef.current) return;
        setCouriers(result.items);
        setTotal(result.total);
        setTotalPages(result.totalPages);
      })
      .catch((err: unknown) => {
        if (requestId !== requestRef.current) return;
        console.error(err);
        setLoadError(err instanceof Error ? err.message : 'Impossible de charger les courriers entrants.');
      })
      .finally(() => {
        if (requestId === requestRef.current) setLoading(false);
      });
  }, [dateFrom, dateTo, debouncedSearch, page, pageSize, priority, selectedStatus]);

  useDfmDataRefresh(refresh, [refresh]);

  useEffect(() => setPage(1), [dateFrom, dateTo, debouncedSearch, pageSize, priority, selectedStatus]);

  const openCourier = async (item: CourierListItem, startInEditMode = false) => {
    setDetailLoadingId(item.id);
    setLoadError(null);
    try {
      const detail = await getCourierById(item.id);
      if (!detail) throw new Error('Courrier introuvable.');
      setSelectedCourier(detail);
      if (startInEditMode) startEditing(detail);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Impossible de charger le courrier.');
    } finally {
      setDetailLoadingId(null);
    }
  };

  const handleRequestSubmitToDirectrice = (id: string) => {
    setPendingCourierId(id);
    setConfirmModalOpen(true);
  };

  const startEditing = (courier: Courier) => {
    setEditSender(courier.sender); setEditSubject(courier.subject); setEditReference(courier.externalReference ?? ''); setEditing(true);
  };
  const saveEdit = async () => {
    if (!selectedCourier || !editSender.trim() || !editSubject.trim()) return;
    const updated = await updateIncomingCourier(selectedCourier.id, {
      sender: editSender, subject: editSubject, externalReference: editReference,
      receptionDate: selectedCourier.receptionDate, documentDate: selectedCourier.documentDate,
      courierType: selectedCourier.courierType, priority: selectedCourier.priority, confidentiality: selectedCourier.confidentiality,
    });
    setCouriers((rows) => rows.map((courier) => courier.id === updated.id ? toCourierListItem(updated) : courier));
    setSelectedCourier(updated); setEditing(false);
  };

  const handleConfirmSubmitToDirectrice = async () => {
    if (!pendingCourierId) return;
    try {
      const updated = await submitCourierToReview(pendingCourierId);
      setCouriers((rows) => rows.map((courier) => courier.id === updated.id ? toCourierListItem(updated) : courier));
      if (selectedCourier?.id === pendingCourierId) setSelectedCourier(updated);
    } catch (err: unknown) {
      console.error(err);
      showError(err instanceof Error ? err.message : 'Échec de la transmission');
    } finally {
      setConfirmModalOpen(false);
      setPendingCourierId(null);
    }
  };

  type StatusFilter = { value: string; label: string };
  const statusFiltersByRole: Record<string, StatusFilter[]> = {
    SECRETAIRE_COURRIER: [
      { value: 'ALL', label: 'Tous' },
      { value: 'ENREGISTRE', label: 'À transmettre' },
      { value: 'A_EXAMINER', label: 'Transmis à la direction' },
      { value: 'RETOUR_SECRETARIAT', label: 'À corriger' },
      { value: 'TERMINE', label: 'Classés directement' },
      { value: 'REJETE', label: 'Sans suite' },
      { value: 'ARCHIVE', label: 'Archivés' },
    ],
    DIRECTRICE: ['ALL', 'A_EXAMINER', 'IMPUTE', 'EN_ATTENTE_SIGNATURE', 'TERMINE', 'REJETE'].map((value) => ({ value, label: value === 'ALL' ? 'Tous' : value })),
    DFM_ADJOINTE: ['ALL', 'A_EXAMINER', 'IMPUTE', 'EN_ATTENTE_SIGNATURE', 'TERMINE', 'REJETE'].map((value) => ({ value, label: value === 'ALL' ? 'Tous' : value })),
    CHEF_UNITE: ['ALL', 'IMPUTE', 'EN_TRAITEMENT', 'TERMINE'].map((value) => ({ value, label: value === 'ALL' ? 'Tous' : value })),
    AGENT_TRAITEMENT: ['ALL', 'IMPUTE', 'EN_TRAITEMENT', 'TERMINE'].map((value) => ({ value, label: value === 'ALL' ? 'Tous' : value })),
  };

  const handleDelete = async () => {
    if (!deleteCourierId) return;
    try {
      await deleteIncomingCourier(deleteCourierId);
      setCouriers((rows) => rows.filter((courier) => courier.id !== deleteCourierId));
      if (selectedCourier?.id === deleteCourierId) setSelectedCourier(null);
    } catch (err: unknown) { showError(err instanceof Error ? err.message : 'Suppression impossible.'); }
    finally { setDeleteCourierId(null); }
  };
  const visibleStatusFilters = statusFiltersByRole[activeUser.roleCode] ?? ['ALL', 'BROUILLON', 'ENREGISTRE', 'A_EXAMINER', 'IMPUTE', 'EN_TRAITEMENT', 'RETOUR_SECRETARIAT', 'EN_ATTENTE_SIGNATURE', 'TERMINE', 'REJETE', 'ARCHIVE'].map((value) => ({ value, label: value === 'ALL' ? 'Tous' : value }));
  const contextualStatusLabel = (status: Courier['status']) => getCourierDisplayStatus({
    courier: { status },
    role: activeUser.roleCode,
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10 animate-fade-in font-sans">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs">
        <div>
          <div className="flex items-center space-x-2 text-[rgb(79,70,229)] text-xs font-semibold">
            <Inbox className="w-4 h-4 text-[rgb(79,70,229)]" />
            <span>Service du Secrétariat & Registre</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight mt-1">
            Registre des Courriers Entrants
          </h1>
          <p className="text-slate-500 text-xs mt-0.5 font-normal">
            Numérotation atomique, enregistrement avec références distinctes et suivi du circuit.
          </p>
        </div>

        {can(activeUser, 'courrier.entrant.creer') && (
          <Link
            href="/courriers-entrants/nouveau"
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white font-bold text-xs shadow-2xs transition-all shrink-0"
          >
            <FilePlus className="w-4 h-4" />
            <span>Enregistrer un courrier</span>
          </Link>
        )}
      </div>

      {/* Filter and Search */}
      {loadError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          Le registre n’a pas pu être chargé : {loadError}
        </div>
      )}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher (N°, Réf, expéditeur, objet)..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[rgb(79,70,229)]"
          />
        </div>

        <div className="flex items-center space-x-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          <Filter className="w-4 h-4 text-slate-400 shrink-0 mr-1" />
          <span className="text-xs text-slate-500 font-semibold shrink-0">Statut:</span>
          {visibleStatusFilters.map((filter) => (
            <button
              key={filter.value}
              onClick={() => setSelectedStatus(filter.value)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedStatus === filter.value
                  ? 'bg-[rgb(79,70,229)] text-white shadow-2xs font-bold'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 font-medium'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 text-xs">
        <select value={priority} onChange={(event) => setPriority(event.target.value as PriorityLevel | 'ALL')} className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold">
          <option value="ALL">Toutes priorités</option><option value="NORMALE">Normale</option><option value="URGENTE">Urgente</option><option value="TRES_URGENTE">Très urgente</option>
        </select>
        <label className="text-slate-500">Du <input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} className="ml-1 rounded-xl border border-slate-200 px-3 py-2 text-slate-700" /></label>
        <label className="text-slate-500">Au <input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} className="ml-1 rounded-xl border border-slate-200 px-3 py-2 text-slate-700" /></label>
        {(priority !== 'ALL' || dateFrom || dateTo) && <button type="button" onClick={() => { setPriority('ALL'); setDateFrom(''); setDateTo(''); }} className="rounded-xl px-3 py-2 font-bold text-indigo-700 hover:bg-indigo-50">Réinitialiser</button>}
      </div>

      {/* Table & Detail Split Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Table Column */}
        <div className={selectedCourier ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="w-full overflow-x-auto">
              <table className="min-w-[920px] w-full text-left text-xs table-fixed">
                <thead className="bg-slate-50 text-slate-600 font-semibold text-[10px] uppercase tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="p-3.5 pl-4 w-40">N° Interne DFM</th>
                    <th className="p-3.5 w-32">Réf. Expéditeur</th>
                    <th className="p-3.5 w-44">Expéditeur</th>
                    <th className="p-3.5">Objet</th>
                    <th className="p-3.5 pr-8 w-36">Statut</th>
                    <th className="p-3.5 pl-4 text-right pr-4 w-24">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {loading && couriers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400 text-xs">
                        <div className="mx-auto h-4 w-48 animate-pulse rounded bg-slate-200" />
                      </td>
                    </tr>
                  ) : couriers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400 text-xs">
                        Aucun courrier ne correspond à vos critères.
                      </td>
                    </tr>
                  ) : (
                    couriers.map((c) => (
                      <tr
                        key={c.id}
                        onClick={() => void openCourier(c)}
                        className={`hover:bg-slate-50 cursor-pointer transition-colors ${
                          selectedCourier?.id === c.id ? 'bg-indigo-50/70 font-semibold' : ''
                        }`}
                      >
                        <td className="p-3.5 pl-4 font-mono text-slate-900 font-bold truncate">{c.internalNumber}</td>
                        <td className="p-3.5 text-slate-500 truncate" title={c.externalReference}>{c.externalReference || '—'}</td>
                        <td className="p-3.5 text-slate-800 truncate" title={c.sender}>{c.sender}</td>
                        <td className="p-3.5 text-slate-700 truncate font-normal" title={c.subject}>{c.subject}</td>
                        <td className="p-3.5 pr-8">
                          <StatusBadge status={c.status} size="sm" label={contextualStatusLabel(c.status)} />
                        </td>
                        <td className="p-3.5 pl-4 text-right pr-4">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              void openCourier(c);
                            }}
                            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600 transition-colors"
                            title="Aperçu du dossier"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {['ENREGISTRE', 'REJETE'].includes(c.status) && can(activeUser, 'courrier.entrant.modifier_brouillon') && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                void openCourier(c, true);
                              }}
                              className="ml-1 p-1.5 rounded-lg hover:bg-indigo-100 text-indigo-600 transition-colors"
                              title="Modifier le courrier"
                              aria-label="Modifier le courrier"
                            >
                              <Pencil className={`w-4 h-4 ${detailLoadingId === c.id ? 'animate-pulse' : ''}`} />
                            </button>
                          )}
                          {['ENREGISTRE', 'REJETE'].includes(c.status) && can(activeUser, 'courrier.entrant.modifier_brouillon') && (
                            <button onClick={(e) => { e.stopPropagation(); setDeleteCourierId(c.id); }} className="ml-1 p-1.5 rounded-lg text-red-600 hover:bg-red-50" title="Supprimer le courrier"><Trash2 className="w-4 h-4" /></button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
              <span className="text-slate-500">{total} courrier{total !== 1 ? 's' : ''}</span>
              <div className="flex items-center gap-2">
                <label className="text-slate-500">Lignes
                  <select value={pageSize} onChange={(event) => setPageSize(Number(event.target.value) as 20 | 30 | 50)} className="ml-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5">
                    <option value={20}>20</option><option value={30}>30</option><option value={50}>50</option>
                  </select>
                </label>
                <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-lg border px-3 py-1.5 font-semibold disabled:opacity-40">Précédent</button>
                <span className="min-w-20 text-center text-slate-600">{totalPages === 0 ? 0 : page} / {totalPages}</span>
                <button type="button" disabled={page >= totalPages || loading} onClick={() => setPage((value) => value + 1)} className="rounded-lg border px-3 py-1.5 font-semibold disabled:opacity-40">Suivant</button>
              </div>
            </div>
          </div>
        </div>

        {/* Selected Detail Drawer */}
        {selectedCourier && (
          <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-lg space-y-4 flex flex-col justify-between animate-fade-in">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[10px] font-mono font-bold text-[rgb(79,70,229)] bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                    Dossier Référence
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 font-mono mt-1">
                    {selectedCourier.internalNumber}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedCourier(null)}
                  className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Status and Step */}
              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">Statut actuel:</span>
                  <StatusBadge status={selectedCourier.status} size="sm" label={contextualStatusLabel(selectedCourier.status)} />
                </div>
                <div className="text-[11px] text-slate-600 font-medium flex items-center space-x-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{selectedCourier.currentStep}</span>
                </div>
              </div>

              {/* Courier Attributes */}
              <div className="space-y-2.5 text-xs">
                <div>
                  <span className="text-slate-400 font-medium block text-[10px]">Réf. Expéditeur:</span>
                  <p className="font-semibold text-slate-800">{selectedCourier.externalReference || 'Aucune'}</p>
                </div>

                <div>
                  <span className="text-slate-400 font-medium block text-[10px]">Expéditeur:</span>
                  <p className="font-semibold text-slate-800">{selectedCourier.sender}</p>
                </div>

                <div>
                  <span className="text-slate-400 font-medium block text-[10px]">Objet du courrier:</span>
                  <p className="font-normal text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200/80 mt-1 leading-relaxed">
                    {selectedCourier.subject}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Date réception:</span>
                    <p className="font-semibold text-slate-800">{selectedCourier.receptionDate}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Type courrier:</span>
                    <p className="font-semibold text-slate-800">{selectedCourier.courierType}</p>
                  </div>
                </div>
              </div>

              {/* Decision / Instructions if exists */}
              {selectedCourier.decisions.length > 0 && (
                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <span className="text-xs font-bold text-slate-800">Décision & Imputation Direction</span>
                  {selectedCourier.decisions.map((d) => (
                    <div key={d.id} className="bg-indigo-50/60 p-3 rounded-2xl border border-indigo-100 space-y-2 text-xs">
                      <div className="flex items-center justify-between text-[11px] text-slate-900 font-bold">
                        <span>{d.decisionType}</span>
                        <span className="font-mono text-slate-500 text-[10px]">{d.createdAt.split('T')[0]}</span>
                      </div>

                      {d.observationDfm && (
                        <p className="text-[11px] text-slate-700 italic bg-white p-2 rounded-xl border border-indigo-100">
                          &quot;{d.observationDfm}&quot;
                        </p>
                      )}

                      <div className="flex flex-wrap gap-1 pt-1">
                        {d.instructions.map((inst) => (
                          <FicheInstructionTag key={inst} code={inst} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Documents List */}
              <div className="border-t border-slate-100 pt-3">
                <span className="text-xs font-bold text-slate-800 block mb-2">Documents Rattachés</span>
                {selectedCourier.documents.map((doc) => (
                  <a
                    key={doc.id}
                    href={doc.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between p-2.5 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 text-xs text-slate-700 transition-colors"
                  >
                    <div className="flex items-center space-x-2 truncate">
                      <FileText className="w-4 h-4 text-[rgb(79,70,229)] shrink-0" />
                      <span className="truncate font-medium">{doc.title}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono shrink-0 ml-2">v{doc.version}</span>
                  </a>
                ))}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="border-t border-slate-100 pt-4 space-y-2">
              {editing && ['ENREGISTRE', 'REJETE'].includes(selectedCourier.status) && (
                <div className="space-y-2 rounded-2xl bg-indigo-50 p-3 text-xs">
                  <input value={editSender} onChange={(event) => setEditSender(event.target.value)} placeholder="Expéditeur" className="w-full rounded-lg border border-slate-200 p-2" />
                  <input value={editReference} onChange={(event) => setEditReference(event.target.value)} placeholder="Référence expéditeur" className="w-full rounded-lg border border-slate-200 p-2" />
                  <textarea value={editSubject} onChange={(event) => setEditSubject(event.target.value)} placeholder="Objet" className="w-full rounded-lg border border-slate-200 p-2" rows={3} />
                  <div className="flex justify-end gap-2"><button onClick={() => setEditing(false)} className="rounded-lg px-3 py-2 text-slate-600">Annuler</button><button onClick={() => void saveEdit()} className="rounded-lg bg-indigo-600 px-3 py-2 font-bold text-white">Enregistrer les modifications</button></div>
                </div>
              )}
              {['ENREGISTRE', 'REJETE'].includes(selectedCourier.status) && can(activeUser, 'courrier.entrant.modifier_brouillon') && !editing && (
                <button onClick={() => startEditing(selectedCourier)} className="w-full py-2.5 border border-indigo-200 text-indigo-700 rounded-xl font-bold text-xs">Modifier le courrier</button>
              )}
              {['ENREGISTRE', 'REJETE'].includes(selectedCourier.status) && can(activeUser, 'courrier.entrant.transmettre_examen') && (
                <button
                  onClick={() => handleRequestSubmitToDirectrice(selectedCourier.id)}
                  className="w-full py-2.5 bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white rounded-xl font-bold text-xs shadow-2xs transition-colors flex items-center justify-center space-x-2"
                >
                  <Send className="w-4 h-4" />
                  <span>Transmettre à la Directrice</span>
                </button>
              )}
              {['ENREGISTRE', 'REJETE'].includes(selectedCourier.status) && can(activeUser, 'courrier.entrant.modifier_brouillon') && (
                <button onClick={() => setDeleteCourierId(selectedCourier.id)} className="w-full py-2.5 border border-red-200 text-red-700 rounded-xl font-bold text-xs">Supprimer le courrier</button>
              )}

              {selectedCourier.status === 'A_EXAMINER' && can(activeUser, 'courrier.examiner') && (
                <Link
                  href={`/a-examiner/${selectedCourier.id}`}
                  className="w-full py-2.5 bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white rounded-xl font-bold text-xs shadow-2xs transition-colors flex items-center justify-center space-x-2"
                >
                  <Eye className="w-4 h-4" />
                  <span>Ouvrir l&apos;écran d&apos;examen DFM</span>
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmModalOpen}
        title="Transmission à la Directrice"
        message="Êtes-vous sûr de vouloir transmettre ce courrier à la boîte d'examen de Mme la Directrice DFM ?"
        confirmText="Transmettre"
        cancelText="Annuler"
        type="info"
        onConfirm={handleConfirmSubmitToDirectrice}
        onCancel={() => setConfirmModalOpen(false)}
      />
      <ConfirmModal isOpen={Boolean(deleteCourierId)} title="Supprimer le courrier" message="Cette suppression est définitive. Voulez-vous continuer ?" confirmText="Supprimer" cancelText="Annuler" type="danger" onConfirm={() => void handleDelete()} onCancel={() => setDeleteCourierId(null)} />
    </div>
  );
}
