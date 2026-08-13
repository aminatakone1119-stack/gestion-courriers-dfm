'use client';

import React, { useCallback, useState } from 'react';
import Link from 'next/link';
import { FileSignature, CheckCircle2, Search, ShieldAlert } from 'lucide-react';
import { listOutgoingCouriers } from '@/lib/courier-client';
import { useCurrentUser } from '@/contexts/AuthContext';
import { useDfmDataRefresh } from '@/hooks/use-dfm-data-refresh';
import { can } from '@/lib/authorization/can';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Courier } from '@/lib/types';

export default function ASignerPage() {
  const currentUser = useCurrentUser();
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [search, setSearch] = useState('');
  const refresh = useCallback(() => { void listOutgoingCouriers().then(setCouriers).catch(() => setCouriers([])); }, []);
  useDfmDataRefresh(refresh);

  if (!can(currentUser, 'signature.appliquer')) {
    return <div className="space-y-3 rounded-2xl border border-red-200 bg-red-50 p-8 text-center"><ShieldAlert className="mx-auto h-12 w-12 text-red-500" /><h1 className="text-lg font-bold text-red-800">Accès réservé</h1><p className="text-xs text-red-600">Vous n’êtes pas autorisé à signer les courriers sortants.</p></div>;
  }

  const pending = couriers.filter((courier) => courier.status === 'EN_ATTENTE_SIGNATURE' && `${courier.internalNumber} ${courier.subject} ${courier.recipientExternal ?? ''}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div><h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900"><FileSignature className="h-5 w-5 text-brand-600" />À signer</h1><p className="mt-1 text-xs text-slate-500">{pending.length} courrier{pending.length !== 1 ? 's' : ''} sortant{pending.length !== 1 ? 's' : ''} en attente de signature.</p></div>
        <div className="relative w-full sm:w-72"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher…" className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-brand-600" /></div>
      </div>
      {pending.length === 0 ? <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-10 text-center"><CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" /><p className="text-sm font-semibold text-slate-800">Aucun courrier à signer</p></div> : <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{pending.map((courier) => <Link key={courier.id} href={`/a-signer/${courier.id}`} className="rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-indigo-300 hover:bg-indigo-50/30"><div className="flex items-center justify-between gap-2"><span className="font-mono text-xs font-bold text-indigo-700">{courier.internalNumber}</span><StatusBadge status={courier.status} size="sm" label="À signer" /></div><h2 className="mt-3 text-sm font-bold text-slate-900">{courier.subject}</h2><p className="mt-1 text-xs text-slate-500">Destinataire : {courier.recipientExternal || 'Non renseigné'}</p><span className="mt-4 inline-flex text-xs font-bold text-indigo-700">Ouvrir pour signer →</span></Link>)}</div>}
    </div>
  );
}
