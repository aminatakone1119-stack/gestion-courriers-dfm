'use client';

import React, { useCallback, useState } from 'react';
import Link from 'next/link';
import { deleteIncomingCourier, listIncomingCouriers, submitCourierToReview, updateIncomingCourier } from '@/lib/courier-client';
import { Courier } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FicheInstructionTag } from '@/components/ui/FicheInstructionTag';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useCurrentUser } from '@/contexts/AuthContext';
import { useDfmDataRefresh } from '@/hooks/use-dfm-data-refresh';
import { can } from '@/lib/authorization/can';
import { showError } from '@/lib/ui-feedback';
import { readCached, writeCached } from '@/lib/client-cache';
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
  const cacheKey = `courriers-entrants:${activeUser.id}`;
  const [couriers, setCouriers] = useState<Courier[]>(() => readCached<Courier[]>(cacheKey) ?? []);
  const [loading, setLoading] = useState(() => readCached<Courier[]>(cacheKey) === null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedCourier, setSelectedCourier] = useState<Courier | null>(null);
  const [editing, setEditing] = useState(false);
  const [editSender, setEditSender] = useState('');
  const [editSubject, setEditSubject] = useState('');
  const [editReference, setEditReference] = useState('');

  // Confirm Modal State
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [pendingCourierId, setPendingCourierId] = useState<string | null>(null);
  const [deleteCourierId, setDeleteCourierId] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    void listIncomingCouriers()
      .then((rows) => {
        setCouriers(rows);
        writeCached(cacheKey, rows);
        setSelectedCourier((prev) => (prev ? rows.find((c) => c.id === prev.id) ?? prev : null));
      })
      .catch((err: unknown) => {
        console.error(err);
        setCouriers([]);
        setLoadError(err instanceof Error ? err.message : 'Impossible de charger les courriers entrants.');
      })
      .finally(() => setLoading(false));
  }, [cacheKey]);

  useDfmDataRefresh(refresh);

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
    setCouriers((rows) => rows.map((courier) => courier.id === updated.id ? updated : courier));
    setSelectedCourier(updated); setEditing(false);
  };

  const handleConfirmSubmitToDirectrice = async () => {
    if (!pendingCourierId) return;
    try {
      const updated = await submitCourierToReview(pendingCourierId);
      const rows = await listIncomingCouriers();
      setCouriers(rows);
      if (selectedCourier?.id === pendingCourierId) setSelectedCourier(updated);
    } catch (err: unknown) {
      console.error(err);
      showError(err instanceof Error ? err.message : 'Échec de la transmission');
    } finally {
      setConfirmModalOpen(false);
      setPendingCourierId(null);
    }
  };

  const filteredCouriers = couriers.filter(c => {
    const matchesSearch =
      c.internalNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.externalReference && c.externalReference.toLowerCase().includes(searchTerm.toLowerCase())) ||
      c.sender.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.subject.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = selectedStatus === 'ALL' || c.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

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
  const secretaryStatusLabels: Partial<Record<Courier['status'], string>> = {
    ENREGISTRE: 'À transmettre',
    A_EXAMINER: 'Transmis à la direction',
    RETOUR_SECRETARIAT: 'À corriger',
    TERMINE: 'Classé directement',
    REJETE: 'Sans suite',
    ARCHIVE: 'Archivé',
  };
  const contextualStatusLabel = (status: Courier['status']) =>
    activeUser.roleCode === 'SECRETAIRE_COURRIER' ? secretaryStatusLabels[status] : undefined;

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

      {/* Table & Detail Split Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Table Column */}
        <div className={selectedCourier ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="w-full overflow-hidden">
              <table className="w-full text-left text-xs table-fixed">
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
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400 text-xs">
                        Chargement du registre…
                      </td>
                    </tr>
                  ) : filteredCouriers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400 text-xs">
                        Aucun courrier ne correspond à vos critères.
                      </td>
                    </tr>
                  ) : (
                    filteredCouriers.map((c) => (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedCourier(c)}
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
                              setSelectedCourier(c);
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
                                setSelectedCourier(c);
                                startEditing(c);
                              }}
                              className="ml-1 p-1.5 rounded-lg hover:bg-indigo-100 text-indigo-600 transition-colors"
                              title="Modifier le courrier"
                              aria-label="Modifier le courrier"
                            >
                              <Pencil className="w-4 h-4" />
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
