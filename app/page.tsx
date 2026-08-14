'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FileCheck,
  FilePlus,
  FolderKanban,
  Inbox,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { DfmStore } from '@/lib/mock-store';
import { listIncomingCouriers, listOutgoingCouriers } from '@/lib/courier-client';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { roleLabel } from '@/lib/role-labels';
import { useCurrentUser } from '@/contexts/AuthContext';
import type { Courier } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PriorityBadge } from '@/components/ui/PriorityBadge';

type DashboardCard = {
  label: string;
  value: number;
  icon: typeof Inbox;
  tone: string;
  href: string;
};

type DashboardMetric = {
  label: string;
  value: number | string;
  tone: string;
};

type QuickAction = {
  label: string;
  description: string;
  href: string;
  icon: typeof Inbox;
  show: boolean;
};

const OPEN_STATUSES = new Set(['ASSIGNEE', 'RECUE', 'EN_COURS']);
const CLOSED_STATUSES = new Set(['TERMINE', 'ARCHIVE', 'REJETE']);

export default function DashboardPage() {
  const activeUser = useCurrentUser();
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  useEffect(() => {
    const refresh = () => {
      if (isSupabaseDataMode()) {
        void Promise.allSettled([listIncomingCouriers(), listOutgoingCouriers()])
          .then(([incomingResult, outgoingResult]) => {
            const incoming = incomingResult.status === 'fulfilled' ? incomingResult.value : [];
            const outgoing = outgoingResult.status === 'fulfilled' ? outgoingResult.value : [];
            setCouriers([...incoming, ...outgoing]);

            if (incomingResult.status === 'rejected' && outgoingResult.status === 'rejected') {
              setDashboardError('Impossible de charger les courriers. Vérifiez votre session et vos permissions.');
            } else if (incomingResult.status === 'rejected') {
              setDashboardError('Les courriers entrants ne sont pas accessibles avec ce profil.');
            } else {
              // L'absence d'accès aux sortants est normale pour certains rôles
              // et ne doit pas annuler les statistiques de leurs affectations.
              setDashboardError(null);
            }
          });
        return;
      }
      setDashboardError(null);
      setCouriers(DfmStore.getCouriers());
    };

    const timer = window.setTimeout(refresh, 0);
    window.addEventListener('storage', refresh);
    window.addEventListener('dfm:data-changed', refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('dfm:data-changed', refresh);
    };
  }, []);

  const incoming = useMemo(() => couriers.filter((courier) => courier.direction === 'ENTRANT'), [couriers]);
  const outgoing = useMemo(() => couriers.filter((courier) => courier.direction === 'SORTANT'), [couriers]);
  const toReview = useMemo(() => incoming.filter((courier) => courier.status === 'A_EXAMINER'), [incoming]);
  const myAssignments = useMemo(
    () => incoming.filter((courier) => courier.assignments.some(
      (assignment) => assignment.unitId === activeUser.unitId || assignment.assignedUserId === activeUser.id
    )),
    [activeUser.id, activeUser.unitId, incoming]
  );
  const openAssignments = useMemo(
    () => myAssignments.filter((courier) => courier.assignments.some(
      (assignment) =>
        (assignment.unitId === activeUser.unitId || assignment.assignedUserId === activeUser.id) &&
        OPEN_STATUSES.has(assignment.status)
    )),
    [activeUser.id, activeUser.unitId, myAssignments]
  );
  const urgent = useMemo(
    () => couriers.filter((courier) =>
      (courier.priority === 'URGENTE' || courier.priority === 'TRES_URGENTE') && !CLOSED_STATUSES.has(courier.status)
    ),
    [couriers]
  );
  const late = useMemo(
    () => couriers.filter((courier) => courier.deadline && courier.deadline < new Date().toISOString().slice(0, 10) && !CLOSED_STATUSES.has(courier.status)),
    [couriers]
  );
  const directionStatistics = useMemo(() => {
    const totalIncoming = incoming.length;
    const completed = incoming.filter((courier) => CLOSED_STATUSES.has(courier.status)).length;
    const inProgress = incoming.filter((courier) =>
      courier.assignments.some((assignment) => OPEN_STATUSES.has(assignment.status))
    ).length;
    const statusRows = [
      { label: 'À examiner', value: toReview.length, tone: 'bg-violet-500' },
      { label: 'En traitement', value: inProgress, tone: 'bg-sky-500' },
      { label: 'Terminés ou archivés', value: completed, tone: 'bg-emerald-500' },
      { label: 'Rejetés', value: incoming.filter((courier) => courier.status === 'REJETE').length, tone: 'bg-slate-400' },
    ];

    return {
      totalIncoming,
      totalOutgoing: outgoing.length,
      totalOpen: incoming.filter((courier) => !CLOSED_STATUSES.has(courier.status)).length,
      completionRate: totalIncoming === 0 ? 0 : Math.round((completed / totalIncoming) * 100),
      statusRows,
    };
  }, [incoming, outgoing, toReview]);

  const role = activeUser.roleCode;
  const isLeadership = role === 'DIRECTRICE' || role === 'DFM_ADJOINTE';
  const isDirectrice = role === 'DIRECTRICE';
  const isStatisticsDashboardRole = true;
  const isOperations = role === 'CHEF_UNITE' || role === 'AGENT_TRAITEMENT';
  const isAdmin = role === 'SUPER_ADMIN' || role === 'ADMIN_SECURITE';
  const title = isLeadership
    ? 'Décisions et priorités de direction'
    : isOperations
      ? 'Mes dossiers à traiter'
      : isAdmin
        ? 'Supervision et administration'
        : 'Réception et suivi du courrier';

  const operationalUrgent = urgent.filter((courier) => myAssignments.includes(courier));
  const operationalLate = late.filter((courier) => myAssignments.includes(courier));
  const operationalCompleted = myAssignments.filter((courier) => CLOSED_STATUSES.has(courier.status));
  const operationalCompletionRate = myAssignments.length === 0
    ? 0
    : Math.round((operationalCompleted.length / myAssignments.length) * 100);

  const dashboardMetrics: DashboardMetric[] = isLeadership
    ? [
        { label: 'Entrants', value: directionStatistics.totalIncoming, tone: 'sky' },
        { label: 'Sortants', value: directionStatistics.totalOutgoing, tone: 'indigo' },
        { label: 'Dossiers ouverts', value: directionStatistics.totalOpen, tone: 'amber' },
        { label: 'À examiner', value: toReview.length, tone: 'violet' },
        { label: 'Retards', value: late.length, tone: 'rose' },
        { label: 'Taux de clôture', value: `${directionStatistics.completionRate}%`, tone: 'emerald' },
      ]
    : isOperations
      ? [
          { label: 'Mes affectations', value: myAssignments.length, tone: 'sky' },
          { label: 'À prendre en charge', value: openAssignments.length, tone: 'violet' },
          { label: 'Urgentes', value: operationalUrgent.length, tone: 'rose' },
          { label: 'Retards', value: operationalLate.length, tone: 'amber' },
          { label: 'Terminées', value: operationalCompleted.length, tone: 'emerald' },
          { label: 'Taux de clôture', value: `${operationalCompletionRate}%`, tone: 'indigo' },
        ]
      : isAdmin
        ? [
            { label: 'Utilisateurs', value: DfmStore.getUsers().length, tone: 'sky' },
            { label: 'Entrants', value: directionStatistics.totalIncoming, tone: 'indigo' },
            { label: 'Dossiers ouverts', value: directionStatistics.totalOpen, tone: 'amber' },
            { label: 'Urgences', value: urgent.length, tone: 'rose' },
            { label: 'Retards', value: late.length, tone: 'violet' },
            { label: 'Taux de clôture', value: `${directionStatistics.completionRate}%`, tone: 'emerald' },
          ]
        : [
            { label: 'Entrants reçus', value: incoming.length, tone: 'sky' },
            { label: 'À transmettre', value: toReview.length, tone: 'violet' },
            { label: 'Sortants', value: outgoing.length, tone: 'indigo' },
            { label: 'Urgences', value: urgent.length, tone: 'rose' },
            { label: 'Retards', value: late.length, tone: 'amber' },
            { label: 'Taux de clôture', value: `${directionStatistics.completionRate}%`, tone: 'emerald' },
          ];

  const dashboardDistribution = isOperations
    ? [
        { label: 'À prendre en charge', value: openAssignments.length, tone: 'bg-violet-500' },
        { label: 'Urgents', value: operationalUrgent.length, tone: 'bg-rose-500' },
        { label: 'Terminés ou archivés', value: operationalCompleted.length, tone: 'bg-emerald-500' },
        { label: 'En retard', value: operationalLate.length, tone: 'bg-amber-500' },
      ]
    : directionStatistics.statusRows;
  const dashboardDistributionTotal = isOperations ? myAssignments.length : directionStatistics.totalIncoming;

  const leadershipCards: DashboardCard[] = [
    { label: 'Total à examiner', value: toReview.length, icon: FileCheck, tone: 'bg-violet-50 text-violet-700', href: '/a-examiner' },
    { label: 'En traitement', value: incoming.filter((courier) => courier.assignments.some((assignment) => OPEN_STATUSES.has(assignment.status))).length, icon: FolderKanban, tone: 'bg-sky-50 text-sky-700', href: '/suivi-courriers' },
    { label: 'Unités actives', value: new Set(incoming.flatMap((courier) => courier.assignments.filter((assignment) => OPEN_STATUSES.has(assignment.status)).map((assignment) => assignment.unitId))).size, icon: Users, tone: 'bg-indigo-50 text-indigo-700', href: '/suivi-courriers' },
    { label: 'Échéances dépassées', value: late.length, icon: AlertTriangle, tone: 'bg-amber-50 text-amber-700', href: '/echeances' },
    { label: 'Dossiers terminés', value: incoming.filter((courier) => CLOSED_STATUSES.has(courier.status)).length, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-700', href: '/archives' },
  ];

  const cards: DashboardCard[] = isLeadership ? leadershipCards : false
    ? [
        { label: 'À examiner', value: toReview.length, icon: FileCheck, tone: 'bg-violet-50 text-violet-700', href: '/a-examiner' },
        { label: 'Urgences ouvertes', value: urgent.length, icon: AlertTriangle, tone: 'bg-rose-50 text-rose-700', href: '/echeances' },
        { label: 'Échéances dépassées', value: late.length, icon: ClipboardList, tone: 'bg-amber-50 text-amber-700', href: '/echeances' },
        { label: 'Courriers traités', value: incoming.filter((courier) => courier.status === 'TERMINE').length, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-700', href: '/archives' },
      ]
    : isOperations
      ? [
          { label: 'Mes affectations', value: myAssignments.length, icon: FolderKanban, tone: 'bg-sky-50 text-sky-700', href: '/affectations' },
          { label: 'À prendre en charge', value: openAssignments.length, icon: ClipboardList, tone: 'bg-violet-50 text-violet-700', href: '/affectations' },
          { label: 'Urgentes', value: urgent.filter((courier) => myAssignments.includes(courier)).length, icon: AlertTriangle, tone: 'bg-rose-50 text-rose-700', href: '/echeances' },
          { label: 'Terminées', value: myAssignments.filter((courier) => courier.status === 'TERMINE').length, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-700', href: '/archives' },
        ]
      : isAdmin
        ? [
            { label: 'Utilisateurs', value: DfmStore.getUsers().length, icon: Users, tone: 'bg-sky-50 text-sky-700', href: '/administration' },
            { label: 'Dossiers ouverts', value: couriers.filter((courier) => courier.status !== 'TERMINE').length, icon: FolderKanban, tone: 'bg-violet-50 text-violet-700', href: '/suivi-courriers' },
            { label: 'Urgences', value: urgent.length, icon: AlertTriangle, tone: 'bg-rose-50 text-rose-700', href: '/echeances' },
            { label: 'Courriers archivés', value: couriers.filter((courier) => courier.status === 'TERMINE').length, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-700', href: '/archives' },
          ]
        : [
            { label: 'Entrants reçus', value: incoming.length, icon: Inbox, tone: 'bg-sky-50 text-sky-700', href: '/courriers-entrants' },
            { label: 'À transmettre', value: toReview.length, icon: FileCheck, tone: 'bg-violet-50 text-violet-700', href: '/a-examiner' },
            { label: 'Sortants', value: outgoing.length, icon: Send, tone: 'bg-emerald-50 text-emerald-700', href: '/courriers-sortants' },
            { label: 'Urgences', value: urgent.length, icon: AlertTriangle, tone: 'bg-rose-50 text-rose-700', href: '/echeances' },
          ];

  const actions: QuickAction[] = [
    { label: isOperations ? 'Suivre mes affectations' : 'Suivre les dossiers', description: 'Accéder directement aux dossiers qui relèvent de votre activité.', href: isOperations ? '/affectations' : '/suivi-courriers', icon: Search, show: true },
    { label: 'Enregistrer un courrier', description: 'Créer et enregistrer un nouveau courrier entrant.', href: '/courriers-entrants/nouveau', icon: FilePlus, show: DfmStore.hasPermission(activeUser, 'courrier.entrant.creer') },
    { label: 'Examiner les dossiers', description: 'Prendre une décision, imputer ou signer.', href: '/a-examiner', icon: FileCheck, show: isLeadership },
    { label: 'Traiter mes affectations', description: 'Prendre en charge, suivre et clôturer mes tâches.', href: '/affectations', icon: ClipboardList, show: isOperations },
    { label: 'Gérer les utilisateurs', description: 'Administrer les comptes, rôles et accès.', href: '/administration', icon: Users, show: DfmStore.hasPermission(activeUser, 'utilisateur.lire') },
    { label: 'Configurer l’organisation', description: 'Gérer les paramètres et les circuits.', href: '/configuration', icon: Settings, show: DfmStore.hasPermission(activeUser, 'parametre.gerer') },
    { label: 'Suivre les courriers', description: 'Consulter l’état des dossiers et les délais.', href: '/suivi-courriers', icon: Search, show: role === 'SECRETAIRE_COURRIER' || isLeadership || isAdmin },
  ];

  const relevantCouriers = isLeadership ? toReview : isOperations ? openAssignments : incoming;

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10 font-sans">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">{roleLabel(role)}</p>
        <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Bonjour, {activeUser.fullName}</h1>
            <p className="mt-1 text-sm text-slate-600">{title}</p>
          </div>
          <Link href="/recherche" className="inline-flex items-center gap-2 self-start rounded-xl bg-slate-100 px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200">
            <Search className="h-4 w-4" /> Rechercher un dossier
          </Link>
        </div>
      </section>

      {dashboardError && (
        <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
          {dashboardError}
        </div>
      )}

      {isStatisticsDashboardRole && (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Vue d’ensemble</h2>
              <p className="text-xs text-slate-500">Les indicateurs clés de la Direction, mis à jour automatiquement.</p>
            </div>
            <Link href="/suivi-courriers" className="text-xs font-bold text-brand-600 hover:underline">Voir le suivi détaillé</Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-6">
            {false && (
              <>
            <div className="rounded-2xl bg-sky-50 p-4"><p className="text-[11px] font-semibold text-sky-700">Entrants</p><p className="mt-1 text-3xl font-extrabold text-sky-950">{directionStatistics.totalIncoming}</p></div>
            <div className="rounded-2xl bg-indigo-50 p-4"><p className="text-[11px] font-semibold text-indigo-700">Sortants</p><p className="mt-1 text-3xl font-extrabold text-indigo-950">{directionStatistics.totalOutgoing}</p></div>
            <div className="rounded-2xl bg-amber-50 p-4"><p className="text-[11px] font-semibold text-amber-700">Dossiers ouverts</p><p className="mt-1 text-3xl font-extrabold text-amber-950">{directionStatistics.totalOpen}</p></div>
            <div className="rounded-2xl bg-violet-50 p-4"><p className="text-[11px] font-semibold text-violet-700">À examiner</p><p className="mt-1 text-3xl font-extrabold text-violet-950">{toReview.length}</p></div>
            <div className="rounded-2xl bg-rose-50 p-4"><p className="text-[11px] font-semibold text-rose-700">Retards</p><p className="mt-1 text-3xl font-extrabold text-rose-950">{late.length}</p></div>
            <div className="rounded-2xl bg-emerald-50 p-4"><p className="text-[11px] font-semibold text-emerald-700">Taux de clôture</p><p className="mt-1 text-3xl font-extrabold text-emerald-950">{directionStatistics.completionRate}%</p></div>
              </>
            )}
            {dashboardMetrics.map((metric) => {
              const colors = metric.tone === 'sky'
                ? 'bg-sky-50 text-sky-700 text-sky-950'
                : metric.tone === 'indigo'
                  ? 'bg-indigo-50 text-indigo-700 text-indigo-950'
                  : metric.tone === 'amber'
                    ? 'bg-amber-50 text-amber-700 text-amber-950'
                    : metric.tone === 'violet'
                      ? 'bg-violet-50 text-violet-700 text-violet-950'
                      : metric.tone === 'rose'
                        ? 'bg-rose-50 text-rose-700 text-rose-950'
                        : 'bg-emerald-50 text-emerald-700 text-emerald-950';
              const [background, label, value] = colors.split(' ');
              return (
                <div key={metric.label} className={`rounded-2xl ${background} p-4`}>
                  <p className={`text-[11px] font-semibold ${label}`}>{metric.label}</p>
                  <p className={`mt-1 text-3xl font-extrabold ${value}`}>{metric.value}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {!isStatisticsDashboardRole && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} href={card.href} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-slate-300 hover:shadow-sm">
              <div className="flex items-start justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{card.label}</p>
                <span className={`rounded-xl p-2 ${card.tone}`}><Icon className="h-5 w-5" /></span>
              </div>
              <p className="mt-4 text-3xl font-extrabold text-slate-900">{card.value}</p>
            </Link>
          );
        })}
        </section>
      )}

      {isStatisticsDashboardRole && (
        <section className="grid gap-6 lg:grid-cols-5">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Répartition dynamique des dossiers</h2>
              <p className="mt-1 text-xs text-slate-500">Calculée automatiquement à partir des courriers entrants.</p>
            </div>
            <div className="mt-5 space-y-4">
              {dashboardDistribution.map((item) => {
                const percentage = dashboardDistributionTotal === 0
                  ? 0
                  : Math.round((item.value / dashboardDistributionTotal) * 100);
                return (
                  <div key={item.label}>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">{item.label}</span>
                      <span className="font-bold text-slate-900">{item.value} <span className="font-normal text-slate-500">({percentage}%)</span></span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${item.tone}`} style={{ width: `${percentage}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="hidden">
            <h2 className="text-sm font-bold text-slate-900">Vue d’ensemble</h2>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-sky-50 p-3"><p className="text-[11px] font-semibold text-sky-700">Entrants</p><p className="mt-1 text-2xl font-extrabold text-sky-950">{directionStatistics.totalIncoming}</p></div>
              <div className="rounded-2xl bg-indigo-50 p-3"><p className="text-[11px] font-semibold text-indigo-700">Sortants</p><p className="mt-1 text-2xl font-extrabold text-indigo-950">{directionStatistics.totalOutgoing}</p></div>
              <div className="rounded-2xl bg-amber-50 p-3"><p className="text-[11px] font-semibold text-amber-700">Dossiers ouverts</p><p className="mt-1 text-2xl font-extrabold text-amber-950">{directionStatistics.totalOpen}</p></div>
              <div className="rounded-2xl bg-emerald-50 p-3"><p className="text-[11px] font-semibold text-emerald-700">Taux de clôture</p><p className="mt-1 text-2xl font-extrabold text-emerald-950">{directionStatistics.completionRate}%</p></div>
            </div>
          </div>
        </section>
      )}

      <section className="grid gap-6 lg:grid-cols-5">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Dossiers prioritaires</h2>
              <p className="mt-1 text-xs text-slate-500">Les dossiers les plus pertinents pour votre rôle.</p>
            </div>
            <Link href={isOperations ? '/affectations' : '/courriers-entrants'} className="inline-flex items-center text-xs font-bold text-brand-600 hover:underline">Voir tout <ArrowRight className="ml-1 h-3.5 w-3.5" /></Link>
          </div>
          <div className="mt-4 divide-y divide-slate-100">
            {relevantCouriers.slice(0, 6).map((courier) => (
              <Link key={courier.id} href={courier.status === 'A_EXAMINER' && isLeadership ? `/a-examiner/${courier.id}` : '/courriers-entrants'} className="flex items-center gap-3 py-3 hover:bg-slate-50">
                <Inbox className="h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-slate-800">{courier.subject}</p><p className="mt-0.5 truncate text-[11px] text-slate-500">{courier.internalNumber} · {courier.sender}</p></div>
                <PriorityBadge priority={courier.priority} />
                <StatusBadge status={courier.status} size="sm" />
              </Link>
            ))}
            {relevantCouriers.length === 0 && <p className="py-8 text-center text-xs text-slate-400">Aucun dossier prioritaire pour le moment.</p>}
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-2">
          <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-brand-600" /><h2 className="text-sm font-bold text-slate-900">Actions rapides</h2></div>
          <div className="mt-4 space-y-2">
            {actions.filter((action) => action.show).map((action) => {
              const Icon = action.icon;
              return <Link key={action.label} href={action.href} className="block rounded-2xl border border-slate-200 p-3 transition hover:border-brand-200 hover:bg-brand-50/30"><div className="flex gap-3"><Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /><div><p className="text-xs font-bold text-slate-800">{action.label}</p><p className="mt-1 text-[11px] leading-relaxed text-slate-500">{action.description}</p></div></div></Link>;
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
