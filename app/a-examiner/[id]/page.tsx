'use client';

import React, { useState, useEffect, use } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { DfmStore } from '@/lib/mock-store';
import { getCourierById, recordDirectorDecision } from '@/lib/courier-client';
import { FICHE_INSTRUCTIONS } from '@/lib/constants';
import { Courier, Decision, FicheInstructionCode, PriorityLevel, UserProfile } from '@/lib/types';

import { StatusBadge } from '@/components/ui/StatusBadge';
import { PriorityBadge } from '@/components/ui/PriorityBadge';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import {
  FileCheck,
  ArrowLeft,
  FileText,
  CheckCircle,
  ShieldCheck,
  Download,
  AlertCircle,
  X,
  Building2,
  Calendar,
  Tag,
  CheckSquare
} from 'lucide-react';

export default function DetailExamenPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const courierId = resolvedParams.id;
  const router = useRouter();

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [courier, setCourier] = useState<Courier | null>(null);
  const [unitsList, setUnitsList] = useState<Array<{ id: string; name: string; code: string }>>([]);

  // Decision Modal State
  const [showDecisionModal, setShowDecisionModal] = useState(false);

  // Decision Form State
  const [decisionType, setDecisionType] = useState<Decision['decisionType']>('IMPUTE');
  const [selectedInstructions, setSelectedInstructions] = useState<FicheInstructionCode[]>([
    'POUR_ATTRIBUTION',
    'DISPOSITION_A_PRENDRE',
  ]);
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>(['DIV_FINANCES']);
  const [priority, setPriority] = useState<PriorityLevel>('NORMALE');
  const [deadline, setDeadline] = useState('2026-08-15');
  const [observationDfmAdjoint, setObservationDfmAdjoint] = useState('');
  const [observationDfm, setObservationDfm] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [applySignature, setApplySignature] = useState(false);

  // Confirm Modal State
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    let cancelled = false;
    const timer = setTimeout(() => {
      void (async () => {
        const user = DfmStore.getCurrentUser();
        if (!cancelled) setCurrentUser(user);
        try {
          const item = await getCourierById(courierId);
          if (!cancelled && item) {
            setCourier(item);
            setPriority(item.priority);
          }
        } catch (err) {
          console.error(err);
        }
        try {
          const { listOrganizationalUnits } = await import('@/lib/org-client');
          const units = await listOrganizationalUnits();
          if (!cancelled) setUnitsList(units.map((u) => ({ id: u.id, name: u.name, code: u.code })));
        } catch {
          if (!cancelled) setUnitsList(DfmStore.getUnits());
        }
      })();
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [courierId]);

  if (!currentUser || !courier) {
    return (
      <div className="p-12 text-center text-slate-500 text-xs font-sans">
        Chargement du dossier de courrier...
      </div>
    );
  }

  const toggleInstruction = (code: FicheInstructionCode) => {
    if (selectedInstructions.includes(code)) {
      setSelectedInstructions(selectedInstructions.filter(i => i !== code));
    } else {
      setSelectedInstructions([...selectedInstructions, code]);
    }
  };

  const toggleUnit = (unitId: string) => {
    if (selectedUnitIds.includes(unitId)) {
      setSelectedUnitIds(selectedUnitIds.filter(u => u !== unitId));
    } else {
      setSelectedUnitIds([...selectedUnitIds, unitId]);
    }
  };

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (decisionType === 'IMPUTE' && selectedUnitIds.length === 0) {
      setFormError('Veuillez sélectionner au moins une unité destinataire pour l\'imputation.');
      return;
    }

    if (decisionType === 'REJETE' && !rejectionReason.trim()) {
      setFormError('Un motif de rejet est obligatoire.');
      return;
    }

    setConfirmModalOpen(true);
  };

  const handleConfirmDecision = async () => {
    try {
      await recordDirectorDecision(courier.id, {
        decisionType,
        instructions: selectedInstructions,
        assignedUnitIds: selectedUnitIds,
        priority,
        deadline,
        observationDfmAdjoint,
        observationDfm,
        rejectionReason,
        applySignature,
      });

      setShowDecisionModal(false);
      router.push('/a-examiner');
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Erreur décision');
    } finally {
      setConfirmModalOpen(false);
    }
  };

  const origDoc = courier.documents[0];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fade-in font-sans">
      {/* Top Header & Actions Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center space-x-3">
          <Link
            href="/a-examiner"
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] font-mono font-semibold text-[rgb(79,70,229)] bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-100">
                Écran d&apos;Examen DFM
              </span>
              <StatusBadge status={courier.status} size="sm" />
              <PriorityBadge priority={courier.priority} />
            </div>
            <h1 className="text-xl font-bold font-mono text-slate-900 tracking-tight mt-0.5">
              N° {courier.internalNumber}
            </h1>
          </div>
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
          {origDoc && (
            <a
              href={origDoc.fileUrl}
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors inline-flex items-center space-x-1.5"
            >
              <Download className="w-4 h-4" />
              <span>Télécharger le PDF</span>
            </a>
          )}

          <button
            onClick={() => setShowDecisionModal(true)}
            className="px-5 py-2.5 bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white font-bold text-xs rounded-xl shadow-2xs transition-all inline-flex items-center space-x-2 cursor-pointer"
          >
            <FileCheck className="w-4 h-4" />
            <span>Examiner & Traiter le Dossier</span>
          </button>
        </div>
      </div>

      {/* Main Full-Width Document Reader View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left / Top: Document Metadata & Details Summary (4 cols) */}
        <div className="lg:col-span-4 bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs space-y-5">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center space-x-2">
            <Building2 className="w-4 h-4 text-[rgb(79,70,229)]" />
            <span>Informations du Courrier</span>
          </h2>

          <div className="space-y-3.5 text-xs">
            <div>
              <span className="text-slate-400 font-bold uppercase text-[10px]">Expéditeur</span>
              <p className="font-bold text-slate-900 leading-snug mt-0.5">{courier.sender}</p>
            </div>

            {courier.externalReference && (
              <div>
                <span className="text-slate-400 font-bold uppercase text-[10px]">Référence Externe</span>
                <p className="font-mono text-slate-800 font-bold">{courier.externalReference}</p>
              </div>
            )}

            <div>
              <span className="text-slate-400 font-bold uppercase text-[10px]">Objet du Courrier</span>
              <p className="font-medium text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-2xl border border-slate-100 mt-1">
                {courier.subject}
              </p>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-slate-500">
              <div className="flex items-center space-x-1.5">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span>Reçu le {courier.receptionDate}</span>
              </div>
              <div className="flex items-center space-x-1 font-bold text-[rgb(79,70,229)]">
                <Tag className="w-3.5 h-3.5" />
                <span>{courier.courierType}</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-[11px] text-slate-500 space-y-1">
              <p>Enregistré par : <strong className="text-slate-800">{courier.registeredBy}</strong></p>
              <p>Pièces rattachées : <strong className="text-slate-800">{courier.documents.length} fichier(s)</strong></p>
            </div>
          </div>
        </div>

        {/* Right / Center: Full Document Sheet Previewer (8 cols) */}
        <div className="lg:col-span-8 bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-bold text-slate-900 flex items-center space-x-2">
              <FileText className="w-4 h-4 text-[rgb(79,70,229)]" />
              <span>Document Aperçu</span>
            </span>
            <span className="text-[11px] font-mono text-slate-400 truncate max-w-[50%]">
              {origDoc ? `${origDoc.fileName} · v${origDoc.version}` : 'Aucun fichier'}
            </span>
          </div>

          {origDoc && origDoc.fileUrl && origDoc.fileUrl !== '#' ? (
            <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-100 min-h-[520px]">
              {origDoc.mimeType?.startsWith('image/') ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={origDoc.fileUrl}
                  alt={origDoc.title}
                  className="w-full max-h-[70vh] object-contain bg-white"
                />
              ) : (
                <iframe
                  title={origDoc.title}
                  src={origDoc.fileUrl}
                  className="w-full min-h-[520px] h-[70vh] bg-white"
                />
              )}
            </div>
          ) : (
            <div className="bg-slate-50 rounded-2xl p-8 border border-slate-200 min-h-[520px] flex flex-col justify-between shadow-inner font-serif text-slate-800 text-xs leading-relaxed relative">
              <div className="space-y-4">
                <div className="flex items-start justify-between border-b border-slate-300 pb-4">
                  <div>
                    <p className="font-bold text-xs uppercase text-slate-800">RÉPUBLIQUE DU MALI</p>
                    <p className="text-[10px] text-slate-500 italic">Un Peuple - Un But - Une Foi</p>
                    <p className="text-xs font-bold text-[rgb(79,70,229)] mt-1">MTFPDS / DFM</p>
                  </div>
                  <div className="text-right font-mono text-xs text-slate-600">
                    <p>Bamako, le {courier.receptionDate}</p>
                    <p className="font-bold text-slate-900 mt-1">{courier.internalNumber}</p>
                  </div>
                </div>

                <div className="pt-2 space-y-2">
                  <p className="font-bold text-slate-900">
                    EXPÉDITEUR :{' '}
                    <span className="font-sans font-semibold text-slate-700">{courier.sender}</span>
                  </p>
                  {courier.externalReference && (
                    <p className="font-bold text-slate-900">
                      RÉFÉRENCE :{' '}
                      <span className="font-mono font-normal text-slate-700">
                        {courier.externalReference}
                      </span>
                    </p>
                  )}
                  <p className="font-bold text-slate-900">
                    OBJET :{' '}
                    <span className="font-sans font-bold text-slate-900 underline">
                      {courier.subject}
                    </span>
                  </p>
                </div>

                <div className="bg-amber-50 border border-amber-100 text-amber-900 p-3 rounded-xl font-sans text-[11px]">
                  Aucun fichier numérisé consultable. Affichage de synthèse métadonnées.
                </div>
              </div>

              {courier.decisions.length > 0 && (
                <div className="mt-6 p-4 bg-indigo-50/90 rounded-2xl border border-indigo-200 flex items-center justify-between text-xs font-sans">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-2xl bg-[rgb(79,70,229)] text-white font-extrabold flex items-center justify-center shrink-0">
                      DFM
                    </div>
                    <div>
                      <span className="font-bold text-slate-900 block">Fiche de Traitement Validée</span>
                      <p className="text-indigo-900 text-[11px]">
                        Décision : {courier.decisions[0].decisionType}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* FULL-SCREEN OVERLAY DECISION MODAL (Attached to document.body via Portal) */}
      {showDecisionModal && mounted && createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in font-sans">
          <form onSubmit={handleRequestSubmit} className="bg-white rounded-3xl max-w-3xl w-full border border-slate-200 shadow-2xl p-6 sm:p-7 space-y-5 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                  <FileCheck className="w-5 h-5 text-[rgb(79,70,229)]" />
                  <span>Fiche de Traitement DFM — N° {courier.internalNumber}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">Sélectionnez la décision, les consignes et les unités destinataires.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowDecisionModal(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error Alert if any */}
            {formError && (
              <div className="p-3.5 bg-red-50 text-red-700 text-xs rounded-2xl border border-red-200 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            {/* 1. Decision Type Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-800 block">
                1. Décision Principale de la Direction *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { type: 'IMPUTE', label: 'Imputer aux Unités', color: 'border-[rgb(79,70,229)] bg-indigo-50 text-indigo-900 font-bold' },
                  { type: 'APPROUVE', label: 'Approuver', color: 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold' },
                  { type: 'REJETE', label: 'Rejeter', color: 'border-red-500 bg-red-50 text-red-900 font-bold' },
                  { type: 'VISER_SIGNER', label: 'Viser & Signer', color: 'border-indigo-500 bg-indigo-50 text-indigo-900 font-bold' },
                  { type: 'CORRECTION_REQUISE', label: 'Demander Correction', color: 'border-amber-500 bg-amber-50 text-amber-900 font-bold' },
                  { type: 'CLASSER_DIRECTEMENT', label: 'Classer Directement', color: 'border-slate-500 bg-slate-100 text-slate-900 font-bold' },
                ].map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => setDecisionType(item.type as any)}
                    className={`p-2.5 rounded-xl border text-xs text-center transition-all cursor-pointer ${
                      decisionType === item.type
                        ? `${item.color} shadow-2xs ring-2 ring-indigo-300`
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Rejection Reason if Rejeté */}
            {decisionType === 'REJETE' && (
              <div className="bg-red-50 p-4 rounded-2xl border border-red-200 space-y-1.5 text-xs">
                <label className="font-bold text-red-900 block">Motif Obligatoire du Rejet *</label>
                <textarea
                  required
                  rows={2}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Spécifiez la raison administrative du rejet..."
                  className="w-full p-2.5 bg-white border border-red-300 rounded-xl text-xs text-red-950 focus:ring-2 focus:ring-red-500"
                />
              </div>
            )}

            {/* 2. Instructions Grid */}
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <label className="text-xs font-bold text-slate-800 block">
                2. Consignes Sélectionnées (Référentiel Fiche de Traitement)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {FICHE_INSTRUCTIONS.map((inst) => {
                  const isChecked = selectedInstructions.includes(inst.code);
                  return (
                    <label
                      key={inst.code}
                      className={`flex items-center space-x-2 p-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                        isChecked
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-bold'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleInstruction(inst.code)}
                        className="rounded border-indigo-300 text-[rgb(79,70,229)] focus:ring-[rgb(79,70,229)]"
                      />
                      <span className="truncate">{inst.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* 3. Recipient Units Picker */}
            {decisionType === 'IMPUTE' && (
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <label className="text-xs font-bold text-slate-800 block">
                  3. Structure(s) Destinataire(s) d&apos;Imputation
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto p-1 bg-slate-50 rounded-2xl border border-slate-200">
                  {unitsList.filter(u => u.id !== 'DFM').map((unit) => {
                    const isSelected = selectedUnitIds.includes(unit.id);
                    return (
                      <label
                        key={unit.id}
                        className={`flex items-center space-x-2 p-2 rounded-xl text-xs cursor-pointer transition-colors border ${
                          isSelected
                            ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-bold'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleUnit(unit.id)}
                          className="rounded border-indigo-300 text-[rgb(79,70,229)] focus:ring-[rgb(79,70,229)]"
                        />
                        <span className="truncate">{unit.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4. Observations & Priority */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-800">Observations DFM / Adjoint</label>
                <textarea
                  rows={2}
                  value={observationDfmAdjoint}
                  onChange={(e) => setObservationDfmAdjoint(e.target.value)}
                  placeholder="Consignes particulières DFM/Adjoint..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-800">Observations Directrice DFM</label>
                <textarea
                  rows={2}
                  value={observationDfm}
                  onChange={(e) => setObservationDfm(e.target.value)}
                  placeholder="Consignes définitives..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs border-t border-slate-100 pt-3">
              <div>
                <label className="font-bold text-slate-800 block mb-1">Priorité du traitement</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  <option value="NORMALE">Normale</option>
                  <option value="URGENTE">Urgent</option>
                  <option value="TRES_URGENTE">Très Urgent</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Échéance limite demandée</label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>
            </div>

            {/* Signature Integration */}
            <div className="bg-indigo-50/80 p-4 rounded-2xl border border-indigo-100 flex items-center justify-between text-xs">
              <div className="space-y-0.5">
                <span className="font-bold text-indigo-950 flex items-center space-x-1.5">
                  <ShieldCheck className="w-4 h-4 text-[rgb(79,70,229)]" />
                  <span>Apposer le Visa / Signature Intérieure</span>
                </span>
                <p className="text-[11px] text-indigo-800">
                  Génère une version signée immuable du courrier au nom de {currentUser.fullName}.
                </p>
              </div>

              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={applySignature}
                  onChange={(e) => setApplySignature(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[rgb(79,70,229)]"></div>
              </label>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end space-x-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setShowDecisionModal(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold"
              >
                Annuler
              </button>

              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white font-bold text-xs shadow-2xs transition-all flex items-center space-x-2 cursor-pointer"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Valider la Décision DFM</span>
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmModalOpen}
        title="Validation de la Décision DFM"
        message={`Confirmez-vous l'enregistrement de la décision "${decisionType}" pour le courrier N° ${courier.internalNumber} ?`}
        confirmText="Confirmer & Valider"
        cancelText="Annuler"
        type="info"
        onConfirm={handleConfirmDecision}
        onCancel={() => setConfirmModalOpen(false)}
      />
    </div>
  );
}
