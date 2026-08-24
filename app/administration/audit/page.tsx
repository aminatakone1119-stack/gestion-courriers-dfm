'use client';

import Link from 'next/link';
import { LockKeyhole, ScrollText } from 'lucide-react';
import { useCurrentUser } from '@/contexts/AuthContext';
import { can } from '@/lib/authorization/can';

export default function AuditPage() {
  const user = useCurrentUser();
  if (!can(user, 'audit.lire')) return <div className="mx-auto max-w-2xl rounded-2xl border border-amber-200 bg-amber-50 p-5">
    <div className="flex items-start gap-3"><LockKeyhole className="mt-0.5 h-5 w-5 text-amber-700"/><div><h1 className="text-base font-bold text-amber-900">Journal d’audit indisponible</h1><p className="mt-1 text-xs leading-relaxed text-amber-800">Votre rôle ne possède pas actuellement l’autorisation de consulter le journal d’audit. Aucune permission n’a été modifiée.</p><Link href="/administration" className="mt-3 inline-flex text-xs font-bold text-amber-900 underline">Retour au tableau de bord</Link></div></div>
  </div>;
  return <div className="mx-auto max-w-7xl space-y-3"><header><p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">Administration</p><h1 className="flex items-center gap-2 text-lg font-bold text-slate-900"><ScrollText className="h-5 w-5"/>Journal d’audit</h1><p className="text-xs text-slate-500">La consultation détaillée et les filtres seront ajoutés dans la prochaine tranche. Le journal reste en lecture seule.</p></header><div className="rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-500">Route préparée — aucune donnée d’audit n’est modifiée.</div></div>;
}
