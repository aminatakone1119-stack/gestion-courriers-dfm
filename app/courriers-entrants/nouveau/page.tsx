'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { DfmStore } from '@/lib/mock-store';
import { COURIER_TYPES } from '@/lib/constants';
import { Courier, PriorityLevel, UserProfile } from '@/lib/types';
import {
  FilePlus,
  ArrowLeft,
  AlertTriangle,
  Upload,
  CheckCircle,
  FileText,
  ShieldAlert
} from 'lucide-react';

export default function NouveauCourrierPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [internalNumPreview, setInternalNumPreview] = useState('');

  // Form State
  const [sender, setSender] = useState('');
  const [externalReference, setExternalReference] = useState('');
  const [receptionDate, setReceptionDate] = useState(new Date().toISOString().split('T')[0]);
  const [documentDate, setDocumentDate] = useState(new Date().toISOString().split('T')[0]);
  const [subject, setSubject] = useState('');
  const [courierType, setCourierType] = useState(COURIER_TYPES[0]);
  const [priority, setPriority] = useState<PriorityLevel>('NORMALE');
  const [confidentiality, setConfidentiality] = useState<'PUBLIC' | 'RESTREINT' | 'CONFIDENTIEL'>('PUBLIC');
  const [fileName, setFileName] = useState<string>('Courrier_Original_Scanne.pdf');
  const [isUploading, setIsUploading] = useState(false);

  // Duplicate warning
  const [duplicateMatch, setDuplicateMatch] = useState<Courier | undefined>(undefined);
  const [hasConfirmedDuplicate, setHasConfirmedDuplicate] = useState(false);

  useEffect(() => {
    const user = DfmStore.getCurrentUser();
    setCurrentUser(user);
    setInternalNumPreview(DfmStore.generateInternalNumber());
  }, []);

  // Check duplicate on sender or external ref change
  useEffect(() => {
    if (sender.length > 3) {
      const match = DfmStore.checkForDuplicate(sender, externalReference, subject);
      setDuplicateMatch(match);
    } else {
      setDuplicateMatch(undefined);
    }
  }, [sender, externalReference, subject]);

  if (!currentUser) return null;

  const canCreate = DfmStore.hasPermission(currentUser, 'courrier.entrant.creer');

  if (!canCreate) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center space-y-3">
        <ShieldAlert className="w-12 h-12 text-red-500 mx-auto" />
        <h2 className="text-lg font-bold text-red-800">Accès Refusé</h2>
        <p className="text-xs text-red-600">
          Vous n'avez pas la permission <code className="font-mono bg-red-100 px-1.5 py-0.5 rounded">courrier.entrant.creer</code> requise pour enregistrer un courrier.
        </p>
        <Link href="/" className="inline-block mt-4 px-4 py-2 bg-red-600 text-white text-xs font-semibold rounded-xl">
          Retour au tableau de bord
        </Link>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!sender.trim() || !subject.trim()) {
      alert('Veuillez remplir l\'expéditeur et l\'objet du courrier.');
      return;
    }

    if (duplicateMatch && !hasConfirmedDuplicate) {
      alert('Un courrier similaire existe déjà. Cochez la case de confirmation de doublon pour poursuivre l\'enregistrement.');
      return;
    }

    try {
      const created = DfmStore.registerIncomingCourier({
        sender,
        externalReference,
        receptionDate,
        documentDate,
        subject,
        courierType,
        priority,
        confidentiality,
        fileName,
      });

      alert(`Courrier N° ${created.internalNumber} enregistré avec succès !`);
      router.push('/courriers-entrants');
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
        <div className="flex items-center space-x-3">
          <Link
            href="/courriers-entrants"
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <span className="text-[10px] font-mono font-bold text-[#6971B0] bg-indigo-50 px-2 py-0.5 rounded">
              Secrétariat DFM - Enregistrement Initial
            </span>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight mt-0.5">
              Enregistrer un Courrier Entrant
            </h1>
          </div>
        </div>

        <div className="text-right">
          <span className="text-[10px] text-slate-400 font-medium block">N° Interne Séquentiel généré :</span>
          <span className="text-sm font-bold font-mono text-pink-600">{internalNumPreview}</span>
        </div>
      </div>

      {/* Duplicate Warning Box */}
      {duplicateMatch && (
        <div className="bg-amber-50 border border-amber-300 p-4 rounded-2xl flex items-start space-x-3 text-xs text-amber-900 shadow-2xs">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1.5 flex-1">
            <span className="font-bold text-amber-950">Alerte de Doublon Potentiel Détecté !</span>
            <p className="text-amber-800">
              Un courrier existant ({duplicateMatch.internalNumber}) provenant de <strong className="font-semibold">{duplicateMatch.sender}</strong> avec la référence <strong className="font-semibold">{duplicateMatch.externalReference || 'sans réf'}</strong> est déjà enregistré.
            </p>
            <label className="flex items-center space-x-2 mt-2 font-medium text-amber-950 cursor-pointer">
              <input
                type="checkbox"
                checked={hasConfirmedDuplicate}
                onChange={(e) => setHasConfirmedDuplicate(e.target.checked)}
                className="rounded border-amber-400 text-pink-600 focus:ring-pink-500"
              />
              <span>Je confirme qu'il s'agit d'un courrier distinct et souhaite poursuivre l'enregistrement.</span>
            </label>
          </div>
        </div>
      )}

      {/* Main Registration Form */}
      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          {/* Dual Reference Section */}
          <div className="space-y-1">
            <label className="font-bold text-slate-800">1. Numéro de Référence Expéditeur (Externe)</label>
            <p className="text-[11px] text-slate-400">Référence portée sur le courrier d'origine par l'expéditeur.</p>
            <input
              type="text"
              value={externalReference}
              onChange={(e) => setExternalReference(e.target.value)}
              placeholder="Ex: N° 104/USJPB-RECT-2026"
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:ring-2 focus:ring-[#6971B0] focus:bg-white"
            />
          </div>

          <div className="space-y-1">
            <label className="font-bold text-slate-800">2. Expéditeur (Organisme / Nom)</label>
            <p className="text-[11px] text-slate-400">Nom complet du Ministère, Université, Société ou Partenaire.</p>
            <input
              type="text"
              required
              value={sender}
              onChange={(e) => setSender(e.target.value)}
              placeholder="Ex: Université des Sciences Juridiques de Bamako"
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#6971B0] focus:bg-white"
            />
          </div>

          {/* Dates */}
          <div className="space-y-1">
            <label className="font-bold text-slate-800">Date du courrier (d'origine)</label>
            <input
              type="date"
              required
              value={documentDate}
              onChange={(e) => setDocumentDate(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#6971B0]"
            />
          </div>

          <div className="space-y-1">
            <label className="font-bold text-slate-800">Date de réception au Secrétariat</label>
            <input
              type="date"
              required
              value={receptionDate}
              onChange={(e) => setReceptionDate(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#6971B0]"
            />
          </div>

          {/* Type and Priority */}
          <div className="space-y-1">
            <label className="font-bold text-slate-800">Type de Courrier</label>
            <select
              value={courierType}
              onChange={(e) => setCourierType(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#6971B0]"
            >
              {COURIER_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-bold text-slate-800">Degré de Priorité</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as PriorityLevel)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#6971B0]"
            >
              <option value="NORMALE">Normale</option>
              <option value="URGENTE">Urgent ⚡</option>
              <option value="TRES_URGENTE">Très Urgent 🚨</option>
            </select>
          </div>
        </div>

        {/* Subject */}
        <div className="space-y-1 text-xs">
          <label className="font-bold text-slate-800">Objet du courrier *</label>
          <textarea
            required
            rows={3}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Saisissez le résumé précis du sujet ou de la demande..."
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#6971B0] focus:bg-white"
          />
        </div>

        {/* File Upload Simulator */}
        <div className="space-y-2 border-t border-slate-100 pt-4 text-xs">
          <label className="font-bold text-slate-800 block">3. Numérisation du Document Principal (PDF)</label>
          <div className="border-2 border-dashed border-slate-200 rounded-2xl p-5 text-center bg-slate-50 hover:bg-slate-100/80 transition-colors">
            <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-slate-700 font-semibold text-xs">
              Glissez-déposez le fichier numérisé ou cliquez pour sélectionner
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">PDF, PNG, JPG jusqu'à 15 Mo</p>

            {fileName && (
              <div className="inline-flex items-center space-x-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-xs text-xs mt-3 text-slate-800 font-medium">
                <FileText className="w-4 h-4 text-pink-500" />
                <span>{fileName}</span>
                <span className="text-[10px] text-slate-400 font-mono">(750 Ko)</span>
              </div>
            )}
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex items-center justify-end space-x-3 border-t border-slate-100 pt-5">
          <Link
            href="/courriers-entrants"
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold transition-colors"
          >
            Annuler
          </Link>

          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-[#6971B0] hover:bg-indigo-700 text-white font-semibold text-xs shadow-md transition-all flex items-center space-x-2"
          >
            <CheckCircle className="w-4 h-4" />
            <span>Confirmer l'Enregistrement N° {internalNumPreview}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
