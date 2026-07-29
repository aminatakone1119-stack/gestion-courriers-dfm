'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { DfmStore } from '@/lib/mock-store';
import { listIncomingCouriers, listOutgoingCouriers } from '@/lib/courier-client';
import { getPilotageStatsAction } from '@/app/actions/pilotage';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { Courier } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PriorityBadge } from '@/components/ui/PriorityBadge';
import {
  Inbox,
  FileCheck,
  Clock,
  CheckCircle2,
  FilePlus,
  ArrowRight,
  AlertTriangle,
  Filter,
  Activity,
  Search,
  Building2,
  Download,
  Zap
} from 'lucide-react';
import { useCurrentUser } from '@/contexts/AuthContext';

export default function DashboardPage() {
  const authUser = useCurrentUser();
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [stats, setStats] = useState({
    totalEntrants: 0,
    totalSortants: 0,
    pendingReview: 0,
    inProcessing: 0,
    completed: 0,
    rejected: 0,
    urgentOpen: 0,
    overdue: 0,
    archived: 0,
  });
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'URGENT' | 'EXAMEN' | 'TRAITEMENT' | 'TERMINE'>('ALL');
  const [tableSearch, setTableSearch] = useState('');

  useEffect(() => {
    const refresh = () => {
      if (isSupabaseDataMode()) {
        void Promise.all([listIncomingCouriers(), listOutgoingCouriers()])
          .then(([inc, out]) => setCouriers([...inc, ...out]))
          .catch(() => setCouriers([]));
        void getPilotageStatsAction().then((res) => {
          if (res.ok) setStats(res.data);
        });
        return;
      }
      setCouriers(DfmStore.getCouriers());
    };
    const timer = setTimeout(refresh, 0);
    window.addEventListener('storage', refresh);
    window.addEventListener('dfm:data-changed', refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('dfm:data-changed', refresh);
    };
  }, []);

  const activeUser = authUser;

  const totalEntrants = stats.totalEntrants || couriers.filter((c) => c.direction === 'ENTRANT').length;
  const pendingReview = stats.pendingReview || couriers.filter((c) => c.status === 'A_EXAMINER').length;
  const inProcessing =
    stats.inProcessing ||
    couriers.filter((c) => c.status === 'IMPUTE' || c.status === 'EN_TRAITEMENT').length;
  const completed = stats.completed || couriers.filter((c) => c.status === 'TERMINE').length;
  const urgentCount =
    stats.urgentOpen ||
    couriers.filter(
      (c) =>
        (c.priority === 'URGENTE' || c.priority === 'TRES_URGENTE') && c.status !== 'TERMINE'
    ).length;
  const overdueCount = stats.overdue;
  const auditCount = stats.totalSortants;

  // Filtered Couriers for Table Data Relevance
  const filteredCouriers = couriers.filter(c => {
    // 1. Category Filter
    if (activeFilter === 'URGENT' && (c.priority !== 'URGENTE' && c.priority !== 'TRES_URGENTE')) return false;
    if (activeFilter === 'EXAMEN' && c.status !== 'A_EXAMINER') return false;
    if (activeFilter === 'TRAITEMENT' && (c.status !== 'IMPUTE' && c.status !== 'EN_TRAITEMENT')) return false;
    if (activeFilter === 'TERMINE' && c.status !== 'TERMINE') return false;

    // 2. Table Text Search
    if (tableSearch.trim()) {
      const q = tableSearch.toLowerCase();
      return (
        c.internalNumber.toLowerCase().includes(q) ||
        c.sender.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        (c.externalReference && c.externalReference.toLowerCase().includes(q))
      );
    }

    return true;
  });

  // Workload breakdown for Divisions (DFM Units)
  const unitStats = [
    { name: 'Division Finances & Budget', code: 'DIV_FIN', count: couriers.filter(c => c.assignments?.some(a => a.unitId === 'DIV_FIN')).length, percentage: 65 },
    { name: 'Division Matériel & Équipements', code: 'DIV_MAT', count: couriers.filter(c => c.assignments?.some(a => a.unitId === 'DIV_MAT')).length, percentage: 40 },
    { name: 'Division Approvisionnements', code: 'DIV_APP', count: couriers.filter(c => c.assignments?.some(a => a.unitId === 'DIV_APP')).length, percentage: 25 },
    { name: 'Régie d\'Avances & Solde', code: 'REGIE', count: couriers.filter(c => c.assignments?.some(a => a.unitId === 'REGIE')).length, percentage: 50 },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10 animate-fade-in font-sans">
      {/* Accueil — thème clair (palette projet) */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-2xs">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500">Bonjour,</p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              {activeUser.fullName}
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm max-w-2xl leading-relaxed">
              Direction des Finances et du Matériel — MTFPDS
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/recherche"
              className="inline-flex items-center space-x-2 px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors"
            >
              <Search className="w-4 h-4" />
              <span>Recherche</span>
            </Link>
            <Link
              href="/echeances"
              className="inline-flex items-center space-x-2 px-3 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-xs rounded-xl border border-amber-100 transition-colors"
            >
              <AlertTriangle className="w-4 h-4" />
              <span>Retards ({overdueCount})</span>
            </Link>
            {DfmStore.hasPermission(activeUser, 'courrier.entrant.creer') && (
              <Link
                href="/courriers-entrants/nouveau"
                className="inline-flex items-center space-x-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-xl transition-colors"
              >
                <FilePlus className="w-4 h-4" />
                <span>Nouveau Courrier</span>
              </Link>
            )}

            {DfmStore.hasPermission(activeUser, 'courrier.examiner') && pendingReview > 0 && (
              <Link
                href="/a-examiner"
                className="inline-flex items-center space-x-2 px-4 py-2.5 bg-secondary hover:bg-secondary-hover text-secondary-foreground font-bold text-xs rounded-xl border border-slate-200 transition-colors"
              >
                <FileCheck className="w-4 h-4 text-brand-600" />
                <span>Examiner ({pendingReview})</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* KPI Cards Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Entrants */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Courriers Entrants</span>
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <Inbox className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <h3 className="text-2xl font-extrabold text-slate-900">{totalEntrants}</h3>
            <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">Total enregistré</span>
          </div>
        </div>

        {/* À Examiner */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">À Examiner</span>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-[rgb(79,70,229)] flex items-center justify-center shrink-0 border border-indigo-100">
              <FileCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <h3 className="text-2xl font-extrabold text-slate-900">{pendingReview}</h3>
            <span className="text-[11px] font-semibold text-[rgb(79,70,229)] bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
              En attente décision
            </span>
          </div>
        </div>

        {/* En Traitement Unités */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">En Traitement</span>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 border border-amber-100">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <h3 className="text-2xl font-extrabold text-slate-900">{inProcessing}</h3>
            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-100">
              Imputés aux unités
            </span>
          </div>
        </div>

        {/* Dossiers Finalisés */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Clôturés / Sortants</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-100">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <h3 className="text-2xl font-extrabold text-slate-900">{completed}</h3>
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
              {auditCount} sortants · {urgentCount} urgents
            </span>
          </div>
        </div>
      </div>

      {/* Urgent Warning Banner */}
      {urgentCount > 0 && (
        <div className="bg-indigo-50/80 border border-indigo-100 p-4 rounded-2xl flex items-center justify-between text-slate-900 text-xs shadow-2xs">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="w-5 h-5 text-[rgb(79,70,229)] shrink-0" />
            <div>
              <span className="font-bold">Attention : {urgentCount} courrier(s) urgent(s) requièrent votre attention.</span>
              <p className="text-slate-600 text-[11px]">Consultez les priorités très urgentes pour respecter les délais réglementaires.</p>
            </div>
          </div>
          <button
            onClick={() => setActiveFilter('URGENT')}
            className="px-3.5 py-1.5 bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white rounded-xl text-xs font-bold transition-colors shrink-0 cursor-pointer"
          >
            Filtrer les urgents
          </button>
        </div>
      )}

      {/* Main Grid: Left Table (70%) & Right Sidebar Info (30%) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column: Data Relevance & Mail Table */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
            {/* Table Header & Controls */}
            <div className="p-5 border-b border-slate-100 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Courriers Récents & Pertinents</h2>
                  <p className="text-xs text-slate-500">Filtrage direct et accès rapide aux dossiers</p>
                </div>
                <Link
                  href="/courriers-entrants"
                  className="text-xs text-[rgb(79,70,229)] hover:underline font-bold inline-flex items-center self-start sm:self-auto"
                >
                  <span>Voir tous les courriers</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </Link>
              </div>

              {/* Data Relevance Filter Pills */}
              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
                <span className="text-[11px] font-semibold text-slate-400 mr-1 inline-flex items-center">
                  <Filter className="w-3 h-3 mr-1" /> Filtrer :
                </span>

                <button
                  onClick={() => setActiveFilter('ALL')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    activeFilter === 'ALL'
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  Tous ({couriers.length})
                </button>

                <button
                  onClick={() => setActiveFilter('EXAMEN')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    activeFilter === 'EXAMEN'
                      ? 'bg-[rgb(79,70,229)] text-white shadow-2xs'
                      : 'bg-indigo-50 text-[rgb(79,70,229)] hover:bg-indigo-100'
                  }`}
                >
                  À Examiner ({pendingReview})
                </button>

                <button
                  onClick={() => setActiveFilter('TRAITEMENT')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    activeFilter === 'TRAITEMENT'
                      ? 'bg-[rgb(79,70,229)] text-white shadow-2xs'
                      : 'bg-indigo-50 text-[rgb(79,70,229)] hover:bg-indigo-100'
                  }`}
                >
                  En Traitement ({inProcessing})
                </button>

                <button
                  onClick={() => setActiveFilter('URGENT')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1 ${
                    activeFilter === 'URGENT'
                      ? 'bg-red-600 text-white shadow-2xs'
                      : 'bg-red-50 text-red-700 hover:bg-red-100'
                  }`}
                >
                  <AlertTriangle className="w-3 h-3 text-current" />
                  <span>Urgents ({urgentCount})</span>
                </button>
              </div>

              {/* Table search bar input */}
              <div className="relative">
                <Search className="absolute left-3.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Filtrer rapidement cette vue (objet, expéditeur, n°)..."
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[rgb(79,70,229)]"
                />
              </div>
            </div>

            {/* Table Content (No Horizontal Scroll Forced) */}
            <div className="w-full overflow-hidden">
              <table className="w-full text-left text-xs table-fixed">
                <thead className="bg-slate-50 text-slate-600 font-semibold text-[10px] uppercase tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="p-3.5 pl-5 w-40">N° Interne</th>
                    <th className="p-3.5 w-44">Expéditeur</th>
                    <th className="p-3.5">Objet</th>
                    <th className="p-3.5 w-28">Statut</th>
                    <th className="p-3.5 w-28">Priorité</th>
                    <th className="p-3.5 text-right pr-5 w-28">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredCouriers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400 text-xs">
                        Aucun courrier ne correspond à vos critères de filtrage actuels.
                      </td>
                    </tr>
                  ) : (
                    filteredCouriers.slice(0, 8).map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3.5 pl-5 font-mono text-slate-900 font-bold truncate">{c.internalNumber}</td>
                        <td className="p-3.5 text-slate-800 truncate" title={c.sender}>{c.sender}</td>
                        <td className="p-3.5 text-slate-700 truncate font-normal" title={c.subject}>{c.subject}</td>
                        <td className="p-3.5">
                          <StatusBadge status={c.status} size="sm" />
                        </td>
                        <td className="p-3.5">
                          <PriorityBadge priority={c.priority} />
                        </td>
                        <td className="p-3.5 text-right pr-5">
                          {c.status === 'A_EXAMINER' && DfmStore.hasPermission(activeUser, 'courrier.examiner') ? (
                            <Link
                              href={`/a-examiner/${c.id}`}
                              className="inline-flex items-center px-3 py-1 bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white rounded-lg text-[11px] font-bold transition-colors shadow-2xs"
                            >
                              Examiner
                            </Link>
                          ) : (
                            <Link
                              href="/courriers-entrants"
                              className="text-[rgb(79,70,229)] hover:underline font-bold text-[11px]"
                            >
                              Détails &rarr;
                            </Link>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Workload per Division & Security Audit */}
        <div className="space-y-5">
          {/* Division Workload Widget */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <Building2 className="w-4 h-4 text-[rgb(79,70,229)]" />
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Répartition par Division</h3>
              </div>
              <span className="text-[10px] font-semibold text-slate-400">Charge DFM</span>
            </div>

            <div className="space-y-3.5">
              {unitStats.map((unit) => (
                <div key={unit.code} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium text-slate-700">
                    <span className="truncate pr-2">{unit.name}</span>
                    <span className="font-bold text-slate-900">{unit.count} dossier(s)</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-[rgb(79,70,229)] h-2 rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(unit.percentage, 10)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Accès audit */}
          <div className="bg-slate-50 border border-slate-200/80 p-5 rounded-3xl space-y-3">
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-900">
              <Activity className="w-4 h-4 text-[rgb(79,70,229)]" />
              <span>Journal d’activité</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {auditCount} événement{auditCount > 1 ? 's' : ''} enregistré{auditCount > 1 ? 's' : ''}.
            </p>
            <Link
              href="/administration"
              className="inline-flex items-center justify-center w-full py-2.5 px-3 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Consulter le journal
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
