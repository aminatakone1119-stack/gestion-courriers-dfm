'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Search, MapPin, CalendarDays, Building2, CircleCheck, Paperclip } from 'lucide-react';
import { listIncomingCouriers } from '@/lib/courier-client';
import { ORGANIZATIONAL_UNITS } from '@/lib/constants';
import type { Courier } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FicheInstructionTag } from '@/components/ui/FicheInstructionTag';

function formatDate(value?: string) {
  if (!value) return 'Non renseignée';
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function unitLabel(unitId?: string) {
  if (!unitId) return 'DFM / Secrétariat';
  return ORGANIZATIONAL_UNITS.find((unit) => unit.id === unitId)?.name ?? unitId;
}

function lastProcessingUnit(courier: Courier) {
  const completed = courier.assignments
    .filter((assignment) => assignment.completedAt)
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))[0];
  if (completed) return { unit: unitLabel(completed.unitId), date: completed.completedAt };

  const active = courier.assignments
    .filter((assignment) => assignment.status === 'EN_COURS' || assignment.status === 'RECUE')
    .sort((a, b) => (b.acknowledgedAt ?? b.assignedAt).localeCompare(a.acknowledgedAt ?? a.assignedAt))[0];
  if (active) return { unit: unitLabel(active.unitId), date: active.acknowledgedAt ?? active.assignedAt };

  const assigned = courier.assignments.at(-1);
  return assigned
    ? { unit: unitLabel(assigned.unitId), date: assigned.assignedAt }
    : { unit: 'DFM / Secrétariat', date: courier.updatedAt };
}

function assignmentStatusLabel(status: string) {
  const labels: Record<string, string> = {
    ASSIGNEE: 'À recevoir',
    RECUE: 'Reçu',
    EN_COURS: 'En cours',
    TERMINEE: 'Terminé',
    REJETEE_ERREUR: 'Erreur signalée',
  };
  return labels[status] ?? status;
}

function latestDecisionWithInstructions(courier: Courier) {
  return [...courier.decisions]
    .filter((decision) => decision.instructions.length > 0)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
}

export default function SuiviCourriersPage() {
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    void listIncomingCouriers()
      .then((items) => {
        if (alive) setCouriers(items);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => { alive = false; };
  }, []);

  const visibleCouriers = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('fr-FR');
    if (!normalized) return couriers;
    return couriers.filter((courier) =>
      [courier.internalNumber, courier.subject, courier.sender, courier.currentStep]
        .filter(Boolean)
        .some((value) => String(value).toLocaleLowerCase('fr-FR').includes(normalized))
    );
  }, [couriers, query]);

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12 font-sans">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-2xs">
        <h1 className="text-xl font-bold text-slate-900">Suivi des courriers</h1>
        <p className="mt-1 text-xs text-slate-500">Consultez l’étape actuelle, les annotations et la dernière structure ayant traité chaque dossier.</p>
        <div className="relative mt-5 max-w-xl">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher par numéro, objet ou expéditeur" className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900" />
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-xs text-slate-500">Chargement du suivi…</div>
      ) : visibleCouriers.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-xs text-slate-500">Aucun courrier ne correspond à la recherche.</div>
      ) : (
        <div className="space-y-3">
          {visibleCouriers.map((courier) => {
            const lastUnit = lastProcessingUnit(courier);
            const completed = courier.status === 'TERMINE' || courier.status === 'ARCHIVE';
            const instructionDecision = latestDecisionWithInstructions(courier);
            return (
              <article key={courier.id} className="bg-white rounded-3xl border border-slate-200 p-5 shadow-2xs grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-4 min-w-0">
                  <p className="text-xs font-mono font-bold text-indigo-700">{courier.internalNumber}</p>
                  <h2 className="mt-1 text-sm font-bold text-slate-900 truncate">{courier.subject}</h2>
                  <p className="mt-1 text-xs text-slate-500 truncate">Expéditeur : {courier.sender}</p>
                </div>
                <div className="lg:col-span-3 space-y-1">
                  <StatusBadge status={courier.status} size="sm" />
                  <p className={`text-xs font-semibold ${completed ? 'text-emerald-700' : 'text-slate-700'}`}>
                    {completed ? 'Traitement terminé' : courier.currentStep || 'En cours de suivi'}
                  </p>
                </div>
                <div className="lg:col-span-3 flex gap-2 text-xs text-slate-600">
                  <Building2 className="w-4 h-4 text-indigo-500 shrink-0" />
                  <div><p className="font-semibold text-slate-800">Dernière structure</p><p>{lastUnit.unit}</p></div>
                </div>
                <div className="lg:col-span-2 flex gap-2 text-xs text-slate-600">
                  {completed ? <CircleCheck className="w-4 h-4 text-emerald-600 shrink-0" /> : <CalendarDays className="w-4 h-4 text-slate-400 shrink-0" />}
                  <div><p className="font-semibold text-slate-800">{completed ? 'Terminé le' : 'Dernière mise à jour'}</p><p>{formatDate(courier.closedAt ?? lastUnit.date ?? courier.updatedAt)}</p></div>
                </div>
                {courier.assignments.length > 0 && (
                  <div className="lg:col-span-12 border-t border-slate-100 pt-3">
                    <p className="mb-2 text-xs font-bold text-slate-800">Suivi par structure destinataire</p>
                    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                      {courier.assignments.map((assignment) => {
                        const actionDate = assignment.completedAt ?? assignment.acknowledgedAt ?? assignment.assignedAt;
                        return (
                          <div key={assignment.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-bold text-slate-800">{unitLabel(assignment.unitId)}</p>
                              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 border border-slate-200">{assignmentStatusLabel(assignment.status)}</span>
                            </div>
                            <p className="mt-1 text-[11px] text-slate-500">{formatDate(actionDate)}</p>
                            {assignment.notes && <p className="mt-2 border-t border-slate-200 pt-2 text-[11px] text-slate-600">{assignment.notes}</p>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                {courier.documents.length > 0 && (
                  <div className="lg:col-span-12 border-t border-slate-100 pt-3">
                    <p className="mb-2 text-xs font-bold text-slate-800">Documents et résultats joints</p>
                    <div className="flex flex-wrap gap-2">
                      {courier.documents.map((document) => (
                        <a key={document.id} href={document.fileUrl} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
                          <Paperclip className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                          <span className="truncate">{document.title}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                {courier.decisions.at(-1)?.observationDfm && (
                  <div className="lg:col-span-12 pt-3 border-t border-slate-100 flex gap-2 text-xs text-slate-600"><MapPin className="w-4 h-4 text-indigo-500 shrink-0" /><span><strong className="text-slate-800">Annotation DFM :</strong> {courier.decisions.at(-1)?.observationDfm}</span></div>
                )}
                {instructionDecision && (
                  <div className="lg:col-span-12 flex items-start gap-2 text-xs text-slate-600">
                    <CircleCheck className="mt-1 w-4 h-4 text-indigo-500 shrink-0" />
                    <div>
                      <strong className="text-slate-800">Dernière décision de la Direction :</strong>
                      <div className="mt-1 flex flex-wrap">
                        {instructionDecision.instructions.map((instruction) => (
                          <FicheInstructionTag key={instruction} code={instruction} />
                        ))}
                      </div>
                      <span className="text-[11px] text-slate-500">{formatDate(instructionDecision.createdAt)}</span>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
