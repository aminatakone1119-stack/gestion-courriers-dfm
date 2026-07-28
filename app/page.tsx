'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { DfmStore } from '@/lib/mock-store';
import { Courier, UserProfile } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PriorityBadge } from '@/components/ui/PriorityBadge';
import {
  Inbox,
  FileCheck,
  CheckSquare,
  Send,
  AlertTriangle,
  Clock,
  CheckCircle2,
  FilePlus,
  ArrowRight,
  TrendingUp,
  ShieldCheck
} from 'lucide-react';

export default function DashboardPage() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [auditCount, setAuditCount] = useState<number>(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentUser(DfmStore.getCurrentUser());
      setCouriers(DfmStore.getCouriers());
      setAuditCount(DfmStore.getAuditLogs().length);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const activeUser = currentUser || DfmStore.getInitialUser();

  const totalEntrants = couriers.filter(c => c.direction === 'ENTRANT').length;
  const pendingReview = couriers.filter(c => c.status === 'A_EXAMINER').length;
  const inProcessing = couriers.filter(c => c.status === 'IMPUTE' || c.status === 'EN_TRAITEMENT').length;
  const completed = couriers.filter(c => c.status === 'TERMINE').length;
  const urgentCount = couriers.filter(c => (c.priority === 'URGENTE' || c.priority === 'TRES_URGENTE') && c.status !== 'TERMINE').length;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-[#2F3A4C] via-[#1E293B] to-[#6971B0] rounded-2xl p-6 text-white shadow-md border border-slate-700/50 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 bg-white/10 backdrop-blur-md border border-white/20 px-3 py-1 rounded-full text-xs font-semibold text-pink-200 mb-2">
              <ShieldCheck className="w-3.5 h-3.5 text-[#EC4887]" />
              <span>Session active : {activeUser.roleCode}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              Bienvenue, {activeUser.fullName}
            </h1>
            <p className="text-slate-200 text-xs sm:text-sm mt-1 max-w-2xl font-normal">
              Système officiel de gestion et de suivi des courriers de la Direction des Finances et du Matériel (MTFPDS).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {DfmStore.hasPermission(activeUser, 'courrier.entrant.creer') && (
              <Link
                href="/courriers-entrants/nouveau"
                className="inline-flex items-center space-x-2 px-4 py-2.5 bg-[#EC4887] hover:bg-pink-600 text-white font-semibold text-xs rounded-xl shadow-md transition-all shrink-0"
              >
                <FilePlus className="w-4 h-4" />
                <span>Nouveau Courrier</span>
              </Link>
            )}

            {DfmStore.hasPermission(activeUser, 'courrier.examiner') && pendingReview > 0 && (
              <Link
                href="/a-examiner"
                className="inline-flex items-center space-x-2 px-4 py-2.5 bg-[#6971B0] hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-md transition-all shrink-0"
              >
                <FileCheck className="w-4 h-4" />
                <span>Boîte d&apos;Examen ({pendingReview})</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
            <Inbox className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Courriers Entrants</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-0.5">{totalEntrants}</h3>
            <span className="text-[10px] text-indigo-600 font-medium">Total enregistré</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-lg bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center shrink-0">
            <FileCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">À Examiner (Direction)</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-0.5">{pendingReview}</h3>
            <span className="text-[10px] text-purple-600 font-medium">En attente de décision</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-lg bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">En Traitement Unités</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-0.5">{inProcessing}</h3>
            <span className="text-[10px] text-amber-600 font-medium">Imputés / En cours</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Dossiers Finalisés</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-0.5">{completed}</h3>
            <span className="text-[10px] text-emerald-600 font-medium">Traités & archivés</span>
          </div>
        </div>
      </div>

      {/* Alert banner if urgent items exist */}
      {urgentCount > 0 && (
        <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-xl flex items-center justify-between text-amber-900 text-xs shadow-2xs">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <span className="font-bold">Attention : {urgentCount} courrier(s) urgent(s) en attente.</span>
              <p className="text-amber-700 text-[11px]">Veuillez vérifier les priorités de traitement pour éviter les retards d&apos;échéance.</p>
            </div>
          </div>
          <Link href="/courriers-entrants" className="px-3 py-1.5 bg-amber-600 text-white rounded-lg text-xs font-semibold hover:bg-amber-700 transition-colors shrink-0">
            Consulter
          </Link>
        </div>
      )}

      {/* Main Recent Items Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-1 h-4 bg-indigo-500 rounded-full"></div>
            <div>
              <h2 className="text-sm font-bold text-slate-800">Derniers Courriers de la DFM</h2>
              <p className="text-xs text-slate-500">Vue d&apos;ensemble synthétique des dossiers en cours</p>
            </div>
          </div>
          <Link href="/courriers-entrants" className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold inline-flex items-center">
            <span>Tous les courriers</span>
            <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-100">
              <tr>
                <th className="p-3.5 pl-5">N° Interne</th>
                <th className="p-3.5">Réf Expéditeur</th>
                <th className="p-3.5">Expéditeur</th>
                <th className="p-3.5">Objet</th>
                <th className="p-3.5">Statut</th>
                <th className="p-3.5">Priorité</th>
                <th className="p-3.5 text-right pr-5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {couriers.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-3.5 pl-5 font-mono text-slate-900 font-semibold">{c.internalNumber}</td>
                  <td className="p-3.5 text-slate-500">{c.externalReference || '—'}</td>
                  <td className="p-3.5 text-slate-800 max-w-xs truncate">{c.sender}</td>
                  <td className="p-3.5 text-slate-700 max-w-md truncate font-normal">{c.subject}</td>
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
                        className="inline-flex items-center px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[11px] font-semibold transition-colors shadow-2xs"
                      >
                        Examiner
                      </Link>
                    ) : (
                      <Link
                        href="/courriers-entrants"
                        className="text-slate-500 hover:text-slate-800 underline text-[11px]"
                      >
                        Détails
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
