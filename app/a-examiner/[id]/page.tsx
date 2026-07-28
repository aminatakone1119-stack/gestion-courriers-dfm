'use client';

import React, { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { DfmStore } from '@/lib/mock-store';
import { FICHE_INSTRUCTIONS, ORGANIZATIONAL_UNITS } from '@/lib/constants';
import { Courier, Decision, FicheInstructionCode, PriorityLevel, UserProfile } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PriorityBadge } from '@/components/ui/PriorityBadge';
import {
  FileCheck,
  ArrowLeft,
  FileText,
  CheckCircle,
  XCircle,
  CheckSquare,
  ShieldCheck,
  Send,
  Download,
  Eye,
  Edit3
} from 'lucide-react';

export default function DetailExamenPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const courierId = resolvedParams.id;
  const router = useRouter();

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [courier, setCourier] = useState<Courier | null>(null);
  const [unitsList, setUnitsList] = useState<Array<{ id: string; name: string; code: string }>>([]);

  // Decision Form state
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

  useEffect(() => {
    const timer = setTimeout(() => {
      const user = DfmStore.getCurrentUser();
      setCurrentUser(user);
      const item = DfmStore.getCourierById(courierId);
      if (item) {
        setCourier(item);
        setPriority(item.priority);
      }
      setUnitsList(DfmStore.getUnits());
    }, 0);
    return () => clearTimeout(timer);
  }, [courierId]);

  if (!currentUser || !courier) {
    return (
      <div className="p-8 text-center text-slate-500 text-xs">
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

  const handleSubmitDecision = (e: React.FormEvent) => {
    e.preventDefault();

    if (decisionType === 'IMPUTE' && selectedUnitIds.length === 0) {
      alert('Veuillez sélectionner au moins une unité destinataire pour l\'imputation.');
      return;
    }

    if (decisionType === 'REJETE' && !rejectionReason.trim()) {
      alert('Un motif de rejet est obligatoire.');
      return;
    }

    try {
      const updated = DfmStore.recordDecision(courier.id, {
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

      alert(`Décision "${decisionType}" enregistrée pour le courrier ${updated.internalNumber} !`);
      router.push('/a-examiner');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const origDoc = courier.documents[0];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
        <div className="flex items-center space-x-3">
          <Link
            href="/a-examiner"
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
                Écran d&apos;Examen DFM
              </span>
              <StatusBadge status={courier.status} size="sm" />
            </div>
            <h1 className="text-xl font-bold font-mono text-slate-900 tracking-tight mt-0.5">
              {courier.internalNumber}
            </h1>
          </div>
        </div>

        <div className="text-right">
          <span className="text-xs text-slate-400 block font-medium">Examined as:</span>
          <span className="text-xs font-bold text-[#6971B0]">{currentUser.fullName}</span>
        </div>
      </div>

      {/* Split Workspace View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Col: Document Viewer Simulator (5 cols) */}
        <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-bold text-slate-800 flex items-center space-x-1.5">
                <FileText className="w-4 h-4 text-pink-500" />
                <span>Document Prévue (Scanné)</span>
              </span>
              {origDoc && (
                <a
                  href={origDoc.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-[#6971B0] hover:underline font-semibold flex items-center space-x-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Télécharger</span>
                </a>
              )}
            </div>

            {/* Simulated Document Preview Paper */}
            <div className="bg-slate-100/80 rounded-2xl p-6 border border-slate-200 min-h-[420px] flex flex-col justify-between shadow-inner font-serif text-slate-800 text-xs leading-relaxed relative">
              <div className="space-y-3">
                <div className="flex items-start justify-between border-b border-slate-300/80 pb-3">
                  <div>
                    <p className="font-bold text-[10px] uppercase text-slate-600">RÉPUBLIQUE DU MALI</p>
                    <p className="text-[9px] text-slate-500 italic">Un Peuple - Un But - Une Foi</p>
                    <p className="text-[10px] font-bold text-[#6971B0] mt-1">MTFPDS / DFM</p>
                  </div>
                  <div className="text-right font-mono text-[10px] text-slate-500">
                    <p>Bamako, le {courier.receptionDate}</p>
                    <p className="font-bold text-slate-900 mt-1">{courier.internalNumber}</p>
                  </div>
                </div>

                <div className="pt-2">
                  <p className="font-bold text-slate-900">EXPÉDITEUR: <span className="font-sans font-normal">{courier.sender}</span></p>
                  {courier.externalReference && (
                    <p className="font-bold text-slate-900">RÉFÉRENCE: <span className="font-mono font-normal">{courier.externalReference}</span></p>
                  )}
                  <p className="font-bold text-slate-900 mt-1">OBJET: <span className="font-sans font-semibold underline">{courier.subject}</span></p>
                </div>

                <div className="bg-white/80 p-4 rounded-xl border border-slate-200 text-slate-700 italic shadow-2xs mt-4">
                  &quot;Par la présente, nous avons l&apos;honneur de vous transmettre pour examen et dispositions à prendre la demande enregistrée sous la référence ci-dessus...&quot;
                </div>
              </div>

              {/* Watermark/Seal Preview if Signature enabled */}
              {applySignature && currentUser.hasActiveSignature && (
                <div className="mt-4 p-3 bg-pink-50/80 rounded-xl border border-pink-200 flex items-center space-x-3 text-[11px] font-sans">
                  <div className="w-10 h-10 rounded-full bg-pink-600 text-white font-bold flex items-center justify-center shrink-0">
                    DFM
                  </div>
                  <div>
                    <span className="font-bold text-pink-950 block">Visa & Signature Intégrés</span>
                    <p className="text-pink-800 text-[10px]">{currentUser.fullName} - {new Date().toLocaleDateString('fr-FR')}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="text-[11px] text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-between">
            <span>Enregistré par: {courier.registeredBy}</span>
            <span className="font-mono">Format: PDF (750 Ko)</span>
          </div>
        </div>

        {/* Right Col: Interactive Fiche de Traitement Form (7 cols) */}
        <form onSubmit={handleSubmitDecision} className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <FileCheck className="w-4 h-4 text-purple-600" />
              <span>FICHE DE TRAITEMENT DES COURRIERS (DFM)</span>
            </h2>
            <PriorityBadge priority={priority} />
          </div>

          {/* 1. Decision Type Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-800 block">
              1. Décision Principale de la Direction *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { type: 'IMPUTE', label: 'Imputer aux Unités', color: 'border-purple-500 bg-purple-50 text-purple-900 font-bold' },
                { type: 'APPROUVE', label: 'Approuver', color: 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold' },
                { type: 'REJETE', label: 'Rejeter', color: 'border-red-500 bg-red-50 text-red-900 font-bold' },
                { type: 'VISER_SIGNER', label: 'Viser & Signer', color: 'border-pink-500 bg-pink-50 text-pink-900 font-bold' },
                { type: 'CORRECTION_REQUISE', label: 'Demander Correction', color: 'border-amber-500 bg-amber-50 text-amber-900 font-bold' },
                { type: 'CLASSER_DIRECTEMENT', label: 'Classer Directement', color: 'border-slate-500 bg-slate-100 text-slate-900 font-bold' },
              ].map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => setDecisionType(item.type as any)}
                  className={`p-2.5 rounded-xl border text-xs text-center transition-all cursor-pointer ${
                    decisionType === item.type
                      ? `${item.color} shadow-xs ring-2 ring-purple-400`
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
            <div className="bg-red-50 p-4 rounded-xl border border-red-200 space-y-1.5 text-xs">
              <label className="font-bold text-red-900 block">Motif Obligatoire du Rejet *</label>
              <textarea
                required
                rows={2}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Spécifiez la raison administrative du rejet..."
                className="w-full p-2.5 bg-white border border-red-300 rounded-lg text-xs text-red-950 focus:ring-2 focus:ring-red-500"
              />
            </div>
          )}

          {/* 2. Instructions Grid from Fiche de Traitement Paper */}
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
                    className={`flex items-center space-x-2 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                      isChecked
                        ? 'bg-purple-50 border-purple-300 text-purple-900 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleInstruction(inst.code)}
                      className="rounded border-purple-300 text-purple-600 focus:ring-purple-500"
                    />
                    <span className="truncate">{inst.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 3. Recipient Organizational Units Picker */}
          {decisionType === 'IMPUTE' && (
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <label className="text-xs font-bold text-slate-800 block">
                3. Structure(s) Destinataire(s) d&apos;Imputation
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1 bg-slate-50 rounded-xl border border-slate-200">
                {unitsList.filter(u => u.id !== 'DFM').map((unit) => {
                  const isSelected = selectedUnitIds.includes(unit.id);
                  return (
                    <label
                      key={unit.id}
                      className={`flex items-center space-x-2 p-2 rounded-lg text-xs cursor-pointer transition-colors border ${
                        isSelected
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-semibold'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleUnit(unit.id)}
                        className="rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="truncate">{unit.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. Observations DFM & DFM/Adjoint */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-slate-800">Observations DFM / Adjoint</label>
              <textarea
                rows={2}
                value={observationDfmAdjoint}
                onChange={(e) => setObservationDfmAdjoint(e.target.value)}
                placeholder="Consignes particulières DFM/Adjoint..."
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#6971B0]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-800">Observations Directrice DFM</label>
              <textarea
                rows={2}
                value={observationDfm}
                onChange={(e) => setObservationDfm(e.target.value)}
                placeholder="Consignes définitives de la Directrice..."
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#6971B0]"
              />
            </div>
          </div>

          {/* Priority & Deadline */}
          <div className="grid grid-cols-2 gap-4 text-xs border-t border-slate-100 pt-3">
            <div>
              <label className="font-bold text-slate-800 block mb-1">Priorité du traitement</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              >
                <option value="NORMALE">Normale</option>
                <option value="URGENTE">Urgent ⚡</option>
                <option value="TRES_URGENTE">Très Urgent 🚨</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-800 block mb-1">Échéance limite demandée</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              />
            </div>
          </div>

          {/* Signature Integration */}
          <div className="bg-pink-50/60 p-4 rounded-xl border border-pink-200 flex items-center justify-between text-xs">
            <div className="space-y-0.5">
              <span className="font-bold text-pink-950 flex items-center space-x-1">
                <ShieldCheck className="w-4 h-4 text-pink-600" />
                <span>Apposer le Visa / Signature Intérieure</span>
              </span>
              <p className="text-[11px] text-pink-800">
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
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pink-600"></div>
            </label>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end space-x-3 border-t border-slate-100 pt-5">
            <Link
              href="/a-examiner"
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold"
            >
              Retour
            </Link>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#6971B0] hover:bg-indigo-700 text-white font-semibold text-xs shadow-md transition-all flex items-center space-x-2"
            >
              <CheckCircle className="w-4 h-4" />
              <span>Valider la Fiche de Traitement DFM</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
