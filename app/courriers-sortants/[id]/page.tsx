'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, FileText, Printer, Send } from 'lucide-react';
import { getCourierById } from '@/lib/courier-client';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Courier } from '@/lib/types';

export default function DetailCourrierSortantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [courier, setCourier] = useState<Courier | null>(null);
  useEffect(() => { void getCourierById(id).then(setCourier).catch(() => setCourier(null)); }, [id]);
  if (!courier) return <div className="p-12 text-center text-xs text-slate-500">Chargement du courrier…</div>;

  return <div className="mx-auto max-w-4xl space-y-6 pb-12 animate-fade-in">
    <div className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3"><Link href="/courriers-sortants" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"><ArrowLeft className="h-5 w-5" /></Link><div><p className="text-xs font-semibold text-indigo-700">Détail du courrier sortant</p><h1 className="font-mono text-xl font-bold text-slate-900">{courier.internalNumber}</h1></div></div>
      <Link href={`/impression/${courier.id}`} target="_blank" className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white"><Printer className="h-4 w-4" />Imprimer</Link>
    </div>
    <div className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4"><div className="flex items-center gap-2 text-sm font-bold text-slate-900"><Send className="h-4 w-4 text-indigo-600" />Informations d’envoi</div><StatusBadge status={courier.status} size="sm" /></div>
      <div className="grid gap-5 sm:grid-cols-2"><div><p className="text-[10px] font-bold uppercase text-slate-400">Destinataire</p><p className="mt-1 text-sm font-semibold text-slate-900">{courier.recipientExternal || 'Non renseigné'}</p></div><div><p className="text-[10px] font-bold uppercase text-slate-400">Date</p><p className="mt-1 text-sm text-slate-700">{courier.documentDate}</p></div></div>
      <div><p className="text-[10px] font-bold uppercase text-slate-400">Objet</p><p className="mt-1 rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">{courier.subject}</p></div>
      {courier.description && <div><p className="text-[10px] font-bold uppercase text-slate-400">Contenu / observations</p><p className="mt-1 whitespace-pre-wrap rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">{courier.description}</p></div>}
      <div className="border-t border-slate-100 pt-4"><p className="flex items-center gap-2 text-xs font-bold text-slate-800"><FileText className="h-4 w-4 text-indigo-600" />Documents associés</p><p className="mt-2 text-xs text-slate-500">{courier.documents.length} document(s) associé(s).</p></div>
    </div>
  </div>;
}
