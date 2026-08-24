'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Building2, GitMerge, RefreshCw, Settings, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { getAdminDashboardAction, type AdminDashboardData } from '@/app/actions/administration-dashboard';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { DfmStore } from '@/lib/mock-store';

const empty: AdminDashboardData = { activeUsers: 0, roles: 0, activeUnits: 0 };

export default function AdministrationDashboardPage() {
  const [data, setData] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    if (!isSupabaseDataMode()) {
      const users = DfmStore.getUsers(); const units = DfmStore.getUnits();
      setData({ activeUsers: users.filter(user => user.active).length, roles: new Set(users.map(user => user.roleCode)).size, activeUnits: units.filter(unit => unit.active).length }); setLoading(false); return;
    }
    void getAdminDashboardAction().then(result => { if (result.ok) setData(result.data); else setError(result.error); }).catch(() => setError('Impossible de charger les indicateurs administratifs.')).finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);
  const metrics = [
    ['Utilisateurs actifs', data.activeUsers, '/administration/utilisateurs', 'bg-sky-50 text-sky-800'],
    ['Rôles', data.roles, '/administration/roles', 'bg-indigo-50 text-indigo-800'],
    ['Unités actives', data.activeUnits, '/administration/organisation', 'bg-emerald-50 text-emerald-800'],
  ] as const;
  const actions = [
    ['Ajouter un utilisateur', '/administration/utilisateurs?action=nouveau', UserPlus], ['Gérer les utilisateurs', '/administration/utilisateurs', Users],
    ['Gérer les rôles', '/administration/roles', ShieldCheck], ['Gérer les unités', '/administration/organisation', Building2],
    ['Gérer les workflows', '/administration/workflows', GitMerge], ['Configuration', '/administration/configuration', Settings],
  ] as const;
  return <div className="mx-auto max-w-7xl space-y-4 pb-8">
    <header className="rounded-2xl border border-slate-200 bg-white px-4 py-3"><p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">Centre d’administration</p><h1 className="text-lg font-bold text-slate-900">Tableau de bord Administrateur</h1><p className="text-xs text-slate-500">État réel des comptes, de l’organisation et de la configuration.</p></header>
    {error && <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"><span>{error}</span><button type="button" onClick={load} className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 font-bold"><RefreshCw className="h-3.5 w-3.5"/>Réessayer</button></div>}
    <section className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">{metrics.map(([label,value,href,tone]) => <Link key={label} href={href} className={`group rounded-xl px-3 py-2.5 ${tone}`}><p className="truncate text-[9px] font-bold uppercase tracking-wide opacity-75">{label}</p><div className="mt-1 flex items-center justify-between"><b className="text-xl leading-none">{loading ? '…' : error ? '—' : value}</b><ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1"/></div></Link>)}</section>
    <section className="rounded-2xl border border-slate-200 bg-white p-4"><h2 className="text-sm font-bold text-slate-900">Actions rapides</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{actions.map(([label,href,Icon]) => <Link key={label} href={href} className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"><span className="flex items-center gap-2"><Icon className="h-4 w-4 text-indigo-600"/>{label}</span><ArrowRight className="h-3.5 w-3.5"/></Link>)}</div></section>
  </div>;
}
