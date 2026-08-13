'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  findDuplicateCourier,
  peekNextInternalNumber,
  registerIncomingCourier,
} from '@/lib/courier-client';
import { PriorityLevel, Courier } from '@/lib/types';
import { PriorityBadge } from '@/components/ui/PriorityBadge';
import { useCurrentUser } from '@/contexts/AuthContext';
import { useNotifications } from '@/contexts/NotificationContext';
import { can } from '@/lib/authorization/can';
import { isAllowedDocumentType } from '@/lib/upload-constraints';
import {
  ArrowLeft,
  AlertTriangle,
  Upload,
  CheckCircle,
  FileText,
  ShieldAlert,
  Building2,
  Calendar,
  FileCheck,
  Tag,
  Trash2,
  Sparkles
} from 'lucide-react';

export default function NouveauCourrierPage() {
  const router = useRouter();
  const activeUser = useCurrentUser();
  const { notify } = useNotifications();
  const [internalNumPreview, setInternalNumPreview] = useState('…');
  const [submitting, setSubmitting] = useState(false);

  const [sender, setSender] = useState('');
  const [externalReference, setExternalReference] = useState('');
  const [receptionDate, setReceptionDate] = useState(new Date().toISOString().split('T')[0]);
  const [documentDate, setDocumentDate] = useState(new Date().toISOString().split('T')[0]);
  const [subject, setSubject] = useState('');
  const [courierType, setCourierType] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('NORMALE');
  const [confidentiality, setConfidentiality] = useState<'PUBLIC' | 'RESTREINT' | 'CONFIDENTIEL'>('PUBLIC');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string>('');

  const [duplicateMatch, setDuplicateMatch] = useState<Courier | undefined>();
  const [hasConfirmedDuplicate, setHasConfirmedDuplicate] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const preview = await peekNextInternalNumber();
        if (cancelled) return;
        setInternalNumPreview(preview);
      } catch {
        if (!cancelled) setInternalNumPreview('Attribué à l’enregistrement');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      void (async () => {
        if (sender.length <= 3) {
          if (!cancelled) setDuplicateMatch(undefined);
          return;
        }
        try {
          const match = await findDuplicateCourier(sender, externalReference, subject);
          if (!cancelled) setDuplicateMatch(match);
        } catch {
          if (!cancelled) setDuplicateMatch(undefined);
        }
      })();
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [sender, externalReference, subject]);

  const canCreate = can(activeUser, 'courrier.entrant.creer');

  if (!canCreate) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-3xl p-8 text-center space-y-3 font-sans max-w-xl mx-auto my-12">
        <ShieldAlert className="w-12 h-12 text-red-500 mx-auto" />
        <h2 className="text-lg font-bold text-red-800">Accès Refusé</h2>
        <p className="text-xs text-red-600">
          Vous n&apos;avez pas la permission{' '}
          <code className="font-mono bg-red-100 px-1.5 py-0.5 rounded">courrier.entrant.creer</code>{' '}
          requise pour enregistrer un courrier.
        </p>
        <Link href="/" className="inline-block mt-4 px-4 py-2 bg-red-600 text-white text-xs font-bold rounded-xl shadow-2xs">
          Retour au tableau de bord
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!sender.trim() || !subject.trim()) {
      notify({ title: 'Informations manquantes', message: "Renseignez l’expéditeur et l’objet du courrier.", tone: 'warning' });
      return;
    }

    if (duplicateMatch && !hasConfirmedDuplicate) {
      notify({ title: 'Doublon potentiel', message: 'Confirmez qu’il s’agit d’un courrier distinct avant de poursuivre.', tone: 'warning' });
      return;
    }

    setSubmitting(true);
    try {
      const created = await registerIncomingCourier({
        sender: sender.trim(),
        externalReference: externalReference.trim(),
        receptionDate,
        documentDate,
        subject: subject.trim(),
        courierType,
        priority,
        confidentiality,
        file: selectedFile,
        fileName: selectedFile?.name || fileName || undefined,
        confirmedDuplicate: hasConfirmedDuplicate,
      });

      notify({ title: 'Courrier enregistré', message: `N° ${created.internalNumber} enregistré avec succès.`, tone: 'success' });
      router.replace('/courriers-entrants');
    } catch (err: unknown) {
      notify({ title: 'Enregistrement impossible', message: err instanceof Error ? err.message : 'Une erreur est survenue.', tone: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      if (!isAllowedDocumentType(selected.type, selected.name)) {
        notify({ title: 'Format non accepté', message: 'Formats autorisés : PDF, PNG, JPG, WEBP, TIFF, DOC et DOCX.', tone: 'warning' });
        e.target.value = '';
        return;
      }
      setSelectedFile(selected);
      setFileName(selected.name);
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setFileName('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fade-in font-sans">
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center space-x-3">
          <Link
            href="/courriers-entrants"
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
            title="Retour au registre"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center space-x-2 text-[rgb(79,70,229)] text-xs font-semibold">
              <Building2 className="w-4 h-4 text-[rgb(79,70,229)]" />
              <span>Secrétariat DFM • Numérotation Automatique & Registre</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight mt-0.5">
              Enregistrer un Nouveau Courrier Entrant
            </h1>
          </div>
        </div>

        <div className="text-right shrink-0 bg-indigo-50/80 px-4 py-2 rounded-2xl border border-indigo-100">
          <span className="text-[10px] text-slate-500 font-semibold block uppercase tracking-wider">N° Interne Attribué :</span>
          <span className="text-sm font-bold font-mono text-[rgb(79,70,229)]">{internalNumPreview}</span>
        </div>
      </div>

      {/* Duplicate Alert if Any */}
      {duplicateMatch && (
        <div className="bg-amber-50 border border-amber-300 p-4 rounded-2xl flex items-start space-x-3 text-xs text-amber-900 shadow-2xs">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1.5 flex-1">
            <span className="font-bold text-amber-950">Alerte de Doublon Potentiel Détecté !</span>
            <p className="text-amber-800">
              Un courrier existant ({duplicateMatch.internalNumber}) provenant de{' '}
              <strong className="font-semibold">{duplicateMatch.sender}</strong> avec la référence{' '}
              <strong className="font-semibold">{duplicateMatch.externalReference || 'sans réf'}</strong> est
              déjà enregistré.
            </p>
            <label className="flex items-center space-x-2 mt-2 font-medium text-amber-950 cursor-pointer">
              <input
                type="checkbox"
                checked={hasConfirmedDuplicate}
                onChange={(e) => setHasConfirmedDuplicate(e.target.checked)}
                className="rounded border-amber-400 text-[rgb(79,70,229)] focus:ring-[rgb(79,70,229)]"
              />
              <span>
                Je confirme qu&apos;il s&apos;agit d&apos;un courrier distinct et souhaite poursuivre
                l&apos;enregistrement.
              </span>
            </label>
          </div>
        </div>
      )}

      {/* Main 2-Column Responsive Layout */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column (2/3 width) - Form Input Cards */}
        <div className="lg:col-span-2 space-y-5">
          {/* Card 1: Expéditeur & Références */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs space-y-4 text-xs">
            <div className="border-b border-slate-100 pb-2 flex items-center space-x-2">
              <Building2 className="w-4 h-4 text-[rgb(79,70,229)]" />
              <h2 className="font-bold text-slate-900 text-sm">1. Origine & Coordonnées de l&apos;Expéditeur</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-bold text-slate-800">N° Référence Expéditeur (Externe)</label>
                <input
                  type="text"
                  value={externalReference}
                  onChange={(e) => setExternalReference(e.target.value)}
                  placeholder="Ex: N° 402/USJPB-RECT-2026"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)] focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-800">Expéditeur (Organisme / Structure) *</label>
                <input
                  type="text"
                  required
                  value={sender}
                  onChange={(e) => setSender(e.target.value)}
                  placeholder="Ex: Université des Sciences Juridiques de Bamako"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)] focus:bg-white font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-800">Date du courrier (d&apos;origine)</label>
                <input
                  type="date"
                  required
                  value={documentDate}
                  onChange={(e) => setDocumentDate(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-800">Date de réception au Secrétariat</label>
                <input
                  type="date"
                  required
                  value={receptionDate}
                  onChange={(e) => setReceptionDate(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)]"
                />
              </div>
            </div>
          </div>

          {/* Card 2: Objet & Typologie */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs space-y-4 text-xs">
            <div className="border-b border-slate-100 pb-2 flex items-center space-x-2">
              <Tag className="w-4 h-4 text-[rgb(79,70,229)]" />
              <h2 className="font-bold text-slate-900 text-sm">2. Classification, Priorité & Objet</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-bold text-slate-800">Type de courrier</label>
                <input
                  type="text"
                  required
                  value={courierType}
                  onChange={(e) => setCourierType(e.target.value)}
                  placeholder="Saisissez le type de courrier"
                  className="w-full mt-1 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-800">Degré de Priorité</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)]"
                >
                  <option value="NORMALE">Normale</option>
                  <option value="URGENTE">Urgent</option>
                  <option value="TRES_URGENTE">Très Urgent</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-800">Objet Officiel du Courrier *</label>
              <textarea
                required
                rows={3}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Saisissez le résumé précis du sujet, de la demande ou de l'intitulé du dossier..."
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)] focus:bg-white leading-relaxed font-normal"
              />
            </div>
          </div>

          {/* Card 3: Numérisation & Drag and Drop File Upload */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs space-y-4 text-xs">
            <div className="border-b border-slate-100 pb-2 flex items-center space-x-2">
              <FileCheck className="w-4 h-4 text-[rgb(79,70,229)]" />
              <h2 className="font-bold text-slate-900 text-sm">3. Numérisation du Document Scanné (PDF)</h2>
            </div>

            <div className="border-2 border-dashed border-indigo-200 rounded-2xl p-6 text-center bg-indigo-50/30 hover:bg-indigo-50/60 transition-colors relative">
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.tif,.tiff,.doc,.docx"
                onChange={handleFileChange}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <Upload className="w-9 h-9 text-[rgb(79,70,229)] mx-auto mb-2" />
              <p className="text-slate-800 font-bold text-xs">
                Glissez-déposez la pièce scannée ou cliquez pour parcourir
              </p>
              <p className="text-[10px] text-slate-400 mt-1 font-normal">
                Formats acceptés : PDF, PNG, JPG, WEBP, TIFF, DOC, DOCX (pas de limite de taille)
              </p>

              {fileName && (
                <div className="inline-flex items-center space-x-3 bg-white px-4 py-2.5 rounded-xl border border-indigo-100 shadow-2xs text-xs mt-4 text-slate-800 font-medium">
                  <FileText className="w-4 h-4 text-[rgb(79,70,229)] shrink-0" />
                  <span className="font-bold">{fileName}</span>
                  <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-mono font-bold">
                    Prêt pour le téléversement
                  </span>
                  <button
                    type="button"
                    onClick={handleRemoveFile}
                    className="p-1 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors shrink-0"
                    title="Supprimer la pièce"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end space-x-3 pt-2">
            <Link
              href="/courriers-entrants"
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold transition-colors"
            >
              Annuler
            </Link>

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-[rgb(79,70,229)] hover:bg-[#4338CA] disabled:opacity-60 text-white font-bold text-xs shadow-2xs transition-all flex items-center space-x-2 cursor-pointer"
            >
              <CheckCircle className="w-4 h-4" />
              <span>
                {submitting
                  ? 'Enregistrement en cours…'
                  : `Valider & Attribuer N° ${internalNumPreview}`}
              </span>
            </button>
          </div>
        </div>

        {/* Right Column (1/3 width) - Live Dynamic Card Preview */}
        <div className="space-y-4 sticky top-6">
          <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
            <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
              <Sparkles className="w-4 h-4 text-[rgb(79,70,229)]" />
              <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Aperçu en Direct de la Fiche</h3>
            </div>

            {/* Courier Preview Card */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-xs text-[rgb(79,70,229)] bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
                  {internalNumPreview}
                </span>
                <PriorityBadge priority={priority} />
              </div>

              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400">Expéditeur :</span>
                <p className="font-bold text-slate-900 text-xs leading-snug">
                  {sender || <span className="text-slate-400 italic font-normal">Saisissez l&apos;expéditeur...</span>}
                </p>
                {externalReference && (
                  <p className="text-[11px] font-mono text-slate-500">Réf. Externe : {externalReference}</p>
                )}
              </div>

              <div className="space-y-1 border-t border-slate-200/60 pt-2">
                <span className="text-[10px] uppercase font-bold text-slate-400">Objet :</span>
                <p className="text-slate-700 leading-relaxed font-normal text-xs">
                  {subject || <span className="text-slate-400 italic">Saisissez l&apos;objet du courrier...</span>}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10px] border-t border-slate-200/60 pt-2 text-slate-500 font-medium">
                <div>
                  <span className="block text-slate-400 font-bold uppercase">Type :</span>
                  <span className="font-bold text-slate-800">{courierType}</span>
                </div>
                <div>
                  <span className="block text-slate-400 font-bold uppercase">Reçu le :</span>
                  <span className="font-mono text-slate-800">{receptionDate}</span>
                </div>
              </div>

              {fileName && (
                <div className="bg-indigo-50/80 p-2 rounded-xl border border-indigo-100 flex items-center space-x-2 text-[11px] text-[rgb(79,70,229)] font-bold">
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{fileName}</span>
                </div>
              )}
            </div>

            <p className="text-[11px] text-slate-400 italic text-center font-normal">
              Cet aperçu reflète exactement l&apos;affichage du macaron dans la boîte d&apos;examen de la Directrice après soumission.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
