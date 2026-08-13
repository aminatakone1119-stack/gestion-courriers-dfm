'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Printer } from 'lucide-react';
import { getCourierById } from '@/lib/courier-client';
import { getSignatureUrlForUser } from '@/lib/org-client';
import type { Courier } from '@/lib/types';

const formatDate = (value?: string) =>
  value ? new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(value)) : '';

export default function FicheImpressionPage() {
  const params = useParams<{ id: string }>();
  const [courier, setCourier] = useState<Courier | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signatureUrl, setSignatureUrl] = useState<string | null>(null);
  const load = useCallback(async () => { try { setCourier(await getCourierById(params.id)); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Courrier introuvable.'); } }, [params.id]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const signer = courier?.documents.find((document) => document.category === 'VERSION_SIGNEE')?.signedBy;
    if (!signer) return void setSignatureUrl(null);
    void getSignatureUrlForUser(signer).then(setSignatureUrl).catch(() => setSignatureUrl(null));
  }, [courier]);

  if (error) return <main className="p-8 text-red-700">{error}</main>;
  if (!courier) return <main className="p-8 text-slate-500">Chargement de la fiche officielle…</main>;
  const signedDocument = courier.documents.find((document) => document.category === 'VERSION_SIGNEE');

  return <main className="min-h-screen bg-slate-100 py-8 print:bg-white print:py-0">
    <div className="mx-auto mb-4 flex max-w-[210mm] justify-end print:hidden"><button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"><Printer className="h-4 w-4" /> Imprimer</button></div>
    <article className="mx-auto min-h-[297mm] max-w-[210mm] bg-white px-[18mm] py-[15mm] font-serif text-[11px] leading-[1.45] text-slate-900 shadow print:shadow-none">
      <header className="grid grid-cols-2 items-start gap-8 text-[9.5px] font-bold uppercase leading-[1.25]">
        <div className="text-left"><p>Ministère du Travail, de la Fonction</p><p>Publique et du Dialogue Social</p><p className="my-1 text-center tracking-[0.3em]">******</p><p>Secrétariat Général</p><p className="my-1 text-center tracking-[0.3em]">******</p><p>Direction des Finances et du Matériel</p><p className="mt-1 text-center tracking-[0.3em]">******</p></div>
        <div className="text-right"><p>République du Mali</p><p>Un Peuple — Un But — Une Foi</p></div>
      </header>
      <div className="mt-8 grid grid-cols-[1fr_auto] items-end gap-6"><div className="font-bold"><p className="text-[9px] uppercase">Lettre N°</p><p className="mt-1 font-mono text-[14px] tracking-[0.14em]">{courier.internalNumber}</p></div><p className="text-right text-[10px] italic">Bamako, le {formatDate(courier.documentDate)}</p></div>
      <section className="mt-7"><div className="ml-auto w-[54%] text-center text-[10px] font-bold leading-[1.2]"><p>La Directrice des Finances et du Matériel</p><p className="mt-6 text-xl italic">À</p></div><p className="mt-4 ml-auto w-[54%] whitespace-pre-line text-center text-[10px] font-semibold">{courier.recipientExternal || 'Destinataire à préciser'}</p><div className="mt-7 border-y border-slate-500 py-2 text-[10px]"><span className="font-bold underline">Objet :</span> {courier.subject}</div><div className="mt-7 whitespace-pre-wrap text-justify leading-[1.7]"><p className="mb-4 indent-8">Madame, Monsieur,</p><p className="indent-8">{courier.description || 'Le contenu du courrier sera renseigné ici.'}</p></div><p className="mt-7 indent-8 text-justify">Je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.</p><div className="mt-12 ml-auto w-[48%] text-center text-[10px] font-bold"><p>La Directrice des Finances et du Matériel</p>{signatureUrl && <img src={signatureUrl} alt="Signature de la Directrice" className="mx-auto my-2 h-14 max-w-[150px] object-contain" />}</div></section>
      <footer className="mt-14 text-[8.5px] leading-relaxed"><p className="font-bold underline">AMPLIATIONS :</p><p>Secrétariat Général — Dossier — Archives — Intéressé(e)</p></footer>
    </article>
  </main>;
}
