'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle, FilePlus2, Send, ShieldAlert } from 'lucide-react';
import { registerOutgoingCourier } from '@/lib/courier-client';
import { useCurrentUser } from '@/contexts/AuthContext';
import { can } from '@/lib/authorization/can';

export default function NouveauCourrierSortantPage() {
  const router = useRouter();
  const activeUser = useCurrentUser();
  const [recipient, setRecipient] = useState('');
  const [subject, setSubject] = useState('');
  const [documentDate, setDocumentDate] = useState(new Date().toISOString().slice(0, 10));
  const [courierType, setCourierType] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const canCreate = can(activeUser, 'courrier.sortant.creer');

  if (!canCreate) {
    return (
      <div className="mx-auto my-12 max-w-xl space-y-3 rounded-3xl border border-red-200 bg-red-50 p-8 text-center font-sans">
        <ShieldAlert className="mx-auto h-12 w-12 text-red-500" />
        <h1 className="text-lg font-bold text-red-800">Accès refusé</h1>
        <p className="text-xs text-red-700">Vous n’avez pas l’autorisation d’enregistrer un courrier sortant.</p>
        <Link href="/courriers-sortants" className="inline-block rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white">
          Retour au registre
        </Link>
      </div>
    );
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (recipient.trim().length < 3 || subject.trim().length < 5 || !courierType.trim()) {
      setFormError('Renseignez le destinataire, le type de courrier et un objet d’au moins 5 caractères.');
      return;
    }

    setSubmitting(true);
    try {
      await registerOutgoingCourier({
        recipientExternal: recipient.trim(),
        subject: subject.trim(),
        documentDate,
        courierType: courierType.trim(),
        description: description.trim(),
      });
      router.push('/courriers-sortants');
    } catch (error: unknown) {
      const message = error instanceof Error
        ? error.message
        : error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
          ? error.message
          : 'Une erreur est survenue.';
      setFormError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12 font-sans animate-fade-in">
      <div className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Link href="/courriers-sortants" className="rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800" title="Retour au registre">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[rgb(79,70,229)]">
              <Send className="h-4 w-4" />
              <span>Registre des courriers sortants</span>
            </div>
            <h1 className="mt-0.5 text-xl font-bold tracking-tight text-slate-900">Enregistrer un courrier sortant</h1>
          </div>
        </div>
        <div className="rounded-2xl border border-indigo-100 bg-indigo-50 px-4 py-2 text-right">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Numéro d’ordre</span>
          <span className="text-xs font-bold text-[rgb(79,70,229)]">Attribué automatiquement</span>
        </div>
      </div>

      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-5 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-2xs">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <FilePlus2 className="h-4 w-4 text-[rgb(79,70,229)]" />
            <h2 className="text-sm font-bold text-slate-900">Informations du courrier</h2>
          </div>

          {formError && (
            <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="recipient" className="text-xs font-bold text-slate-800">Destinataire *</label>
              <input id="recipient" required value={recipient} onChange={(event) => setRecipient(event.target.value)} placeholder="Ex. Direction générale du budget" className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-medium outline-none transition-all focus:border-[rgb(79,70,229)] focus:bg-white focus:ring-2 focus:ring-[rgb(79,70,229)]/20" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="date" className="text-xs font-bold text-slate-800">Date du courrier *</label>
              <input id="date" type="date" required value={documentDate} onChange={(event) => setDocumentDate(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none transition-all focus:border-[rgb(79,70,229)] focus:bg-white focus:ring-2 focus:ring-[rgb(79,70,229)]/20" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="courierType" className="text-xs font-bold text-slate-800">Type de courrier *</label>
              <input id="courierType" required value={courierType} onChange={(event) => setCourierType(event.target.value)} placeholder="Ex. Note de service, lettre, réponse" className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-medium outline-none transition-all focus:border-[rgb(79,70,229)] focus:bg-white focus:ring-2 focus:ring-[rgb(79,70,229)]/20" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="subject" className="text-xs font-bold text-slate-800">Objet officiel du courrier *</label>
            <textarea id="subject" required rows={3} value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Saisissez l’objet précis du courrier sortant…" className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed outline-none transition-all focus:border-[rgb(79,70,229)] focus:bg-white focus:ring-2 focus:ring-[rgb(79,70,229)]/20" />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="description" className="text-xs font-bold text-slate-800">Contenu ou observations</label>
            <textarea id="description" rows={6} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Ajoutez le contenu, les précisions ou les observations utiles…" className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed outline-none transition-all focus:border-[rgb(79,70,229)] focus:bg-white focus:ring-2 focus:ring-[rgb(79,70,229)]/20" />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          <Link href="/courriers-sortants" className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100">Annuler</Link>
          <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 rounded-xl bg-[rgb(79,70,229)] px-6 py-2.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-[#4338CA] disabled:opacity-60">
            <CheckCircle className="h-4 w-4" />
            <span>{submitting ? 'Enregistrement en cours…' : 'Enregistrer le courrier sortant'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
