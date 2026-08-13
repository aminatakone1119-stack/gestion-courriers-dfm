'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Calendar,
  CheckCircle,
  Download,
  Eye,
  FileSignature,
  FileText,
  Send,
  Users,
} from 'lucide-react';
import { getCourierById, signOutgoingCourier } from '@/lib/courier-client';
import type { Courier } from '@/lib/types';

const UNITS = [
  { id: 'DIV_COMPTA_MATIERES', label: 'DCM' },
  { id: 'DIV_APPRO', label: 'DAMP' },
  { id: 'DIV_FINANCES', label: 'DF' },
  { id: 'CDI', label: 'CDI' },
  { id: 'REGIE_SPECIALE', label: 'Régie spéciale' },
  { id: 'REGIE_AVANCES', label: 'Régie d’avances' },
];

export default function SignerCourrierSortantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [courier, setCourier] = useState<Courier | null>(null);
  const [destination, setDestination] = useState<'SECRETARIAT' | 'UNITES'>('SECRETARIAT');
  const [unitIds, setUnitIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void getCourierById(id).then(setCourier).catch(() => setCourier(null));
  }, [id]);

  const toggleUnit = (unitId: string) => {
    setUnitIds((items) =>
      items.includes(unitId) ? items.filter((item) => item !== unitId) : [...items, unitId]
    );
  };

  const sign = async () => {
    if (!courier) return;
    if (destination === 'UNITES' && unitIds.length === 0) {
      setError('Sélectionnez au moins une unité.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await signOutgoingCourier(courier.id, destination, unitIds);
      router.replace('/a-signer');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Signature impossible.');
    } finally {
      setSaving(false);
    }
  };

  if (!courier) {
    return <div className="p-12 text-center text-xs text-slate-500">Chargement du courrier…</div>;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12 animate-fade-in">
      <div className="flex items-center gap-3 rounded-3xl border border-slate-200 bg-white p-5">
        <Link href="/a-signer" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <p className="text-xs font-semibold text-indigo-700">Signature du courrier sortant</p>
          <h1 className="font-mono text-xl font-bold text-slate-900">{courier.internalNumber}</h1>
        </div>
      </div>

      <section className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">Destinataire</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {courier.recipientExternal || 'Non renseigné'}
            </p>
          </div>
          <div>
            <p className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-400">
              <Calendar className="h-3.5 w-3.5" /> Date du courrier
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {courier.documentDate || 'Non renseignée'}
            </p>
          </div>
        </div>

        <div>
          <p className="text-[10px] font-bold uppercase text-slate-400">Objet</p>
          <p className="mt-1 rounded-2xl bg-slate-50 p-3 text-sm text-slate-700">{courier.subject}</p>
        </div>

        <div>
          <p className="text-[10px] font-bold uppercase text-slate-400">Contenu du courrier</p>
          <p className="mt-1 whitespace-pre-wrap rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
            {courier.description?.trim() || 'Aucun contenu textuel renseigné.'}
          </p>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FileText className="h-4 w-4 text-indigo-600" /> Documents à vérifier avant signature
          </h2>
          <div className="mt-3 space-y-2">
            {courier.documents.length === 0 ? (
              <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                Aucun document n’est joint à ce courrier.
              </p>
            ) : (
              courier.documents.map((document) => {
                const available = Boolean(document.fileUrl && document.fileUrl !== '#');
                return (
                  <div
                    key={document.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-800">{document.title}</p>
                      <p className="truncate text-[10px] text-slate-500">
                        {document.fileName} · version {document.version}
                      </p>
                    </div>
                    {available ? (
                      <div className="flex shrink-0 gap-2">
                        <a
                          href={document.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
                        >
                          <Eye className="h-3.5 w-3.5" /> Consulter
                        </a>
                        <a
                          href={document.fileUrl}
                          download={document.fileName}
                          className="inline-flex items-center rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                          aria-label={`Télécharger ${document.title}`}
                        >
                          <Download className="h-4 w-4" />
                        </a>
                      </div>
                    ) : (
                      <span className="shrink-0 text-[10px] font-semibold text-amber-700">Fichier indisponible</span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FileSignature className="h-5 w-5 text-indigo-600" /> Signer puis transmettre
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setDestination('SECRETARIAT')}
              className={`rounded-2xl border p-4 text-left text-xs ${destination === 'SECRETARIAT' ? 'border-indigo-500 bg-indigo-50 text-indigo-900' : 'border-slate-200 bg-white text-slate-700'}`}
            >
              <Send className="mb-2 h-4 w-4" />
              <strong className="block">Au secrétariat</strong>
              <span>Pour expédition au destinataire extérieur.</span>
            </button>
            <button
              type="button"
              onClick={() => setDestination('UNITES')}
              className={`rounded-2xl border p-4 text-left text-xs ${destination === 'UNITES' ? 'border-indigo-500 bg-indigo-50 text-indigo-900' : 'border-slate-200 bg-white text-slate-700'}`}
            >
              <Users className="mb-2 h-4 w-4" />
              <strong className="block">Aux unités</strong>
              <span>Pour une transmission interne directe.</span>
            </button>
          </div>
          {destination === 'UNITES' && (
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {UNITS.map((unit) => (
                <label key={unit.id} className="flex items-center gap-2 rounded-xl border border-slate-200 p-2 text-xs">
                  <input
                    type="checkbox"
                    checked={unitIds.includes(unit.id)}
                    onChange={() => toggleUnit(unit.id)}
                  />
                  {unit.label}
                </label>
              ))}
            </div>
          )}
        </div>

        {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>}

        <div className="flex justify-end border-t border-slate-100 pt-5">
          <button
            type="button"
            disabled={saving}
            onClick={() => void sign()}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white disabled:opacity-60"
          >
            <CheckCircle className="h-4 w-4" />
            {saving ? 'Signature…' : 'Signer et transmettre'}
          </button>
        </div>
      </section>
    </div>
  );
}
