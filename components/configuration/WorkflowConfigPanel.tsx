'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  archiveWorkflowAction,
  createWorkflowDraftAction,
  deleteWorkflowStepAction,
  deleteWorkflowTransitionAction,
  duplicateWorkflowVersionAction,
  listCourierTypesAdminAction,
  listInstructionsAdminAction,
  listWorkflowTemplatesAction,
  publishWorkflowAction,
  saveCourierTypeAction,
  saveInstructionAction,
  upsertWorkflowStepAction,
  upsertWorkflowTransitionAction,
} from '@/app/actions/workflows';
import type { WorkflowStep, WorkflowTemplate, WorkflowTransition } from '@/core/application/workflow-ports';
import { can } from '@/lib/authorization/can';
import { useCurrentUser } from '@/contexts/AuthContext';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { GitMerge, Plus, Save, Copy, Archive, Send, Trash2, Layers } from 'lucide-react';

const STEP_TYPES = [
  'REGISTRATION',
  'REVIEW',
  'DECISION',
  'SIGNATURE',
  'ASSIGNMENT',
  'TASK',
  'CLOSURE',
] as const;

export type WorkflowConfigSection = 'CIRCUITS' | 'TYPES' | 'CONSIGNES';

export function WorkflowConfigPanel({
  initialSection = 'CIRCUITS',
  sections = ['CIRCUITS', 'TYPES', 'CONSIGNES'],
}: {
  initialSection?: WorkflowConfigSection;
  sections?: WorkflowConfigSection[];
}) {
  const user = useCurrentUser();
  const [templates, setTemplates] = useState<WorkflowTemplate[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [types, setTypes] = useState<
    Array<{
      id: string;
      code: string;
      name: string;
      defaultPriority: string;
      defaultWorkflowId?: string;
      defaultInstructions: string[];
      defaultUnits: string[];
      active: boolean;
    }>
  >([]);
  const [instructions, setInstructions] = useState<
    Array<{ code: string; label: string; category: string; active: boolean }>
  >([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<WorkflowConfigSection>(initialSection);

  const selected = templates.find((t) => t.id === selectedId) ?? null;

  const refresh = useCallback(async () => {
    if (!isSupabaseDataMode()) {
      setError('Activez NEXT_PUBLIC_DFM_DATA_BACKEND=supabase pour gérer les workflows.');
      return;
    }
    setError(null);
    const [wf, tp, inst] = await Promise.all([
      listWorkflowTemplatesAction(),
      listCourierTypesAdminAction(),
      listInstructionsAdminAction(),
    ]);
    if (!wf.ok) {
      setError(wf.error);
      return;
    }
    setTemplates(wf.data);
    if (!selectedId && wf.data[0]) setSelectedId(wf.data[0].id);
    if (tp.ok) setTypes(tp.data);
    if (inst.ok) setInstructions(inst.data);
  }, [selectedId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refresh();
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const canEdit = can(user, 'workflow.creer') || can(user, 'workflow.gerer') || user.roleCode === 'SUPER_ADMIN';
  const canPublish = can(user, 'workflow.publier') || can(user, 'workflow.gerer') || user.roleCode === 'SUPER_ADMIN';

  const notify = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(null), 3500);
  };

  const handleCreateDraft = async () => {
    const code = prompt('Code technique du workflow (ex: ENTRANT_CUSTOM)', 'ENTRANT_CUSTOM');
    const name = prompt('Nom affiché', 'Nouveau circuit');
    if (!code || !name) return;
    const res = await createWorkflowDraftAction({ code, name });
    if (!res.ok) return setError(res.error);
    notify('Brouillon créé');
    setSelectedId(res.data.id);
    await refresh();
  };

  const handlePublish = async () => {
    if (!selected) return;
    const res = await publishWorkflowAction(selected.id);
    if (!res.ok) return setError(res.error);
    notify(`Version ${res.data.version} publiée`);
    await refresh();
  };

  const handleDuplicate = async () => {
    if (!selected) return;
    const res = await duplicateWorkflowVersionAction(selected.id);
    if (!res.ok) return setError(res.error);
    notify(`Nouvelle version brouillon v${res.data.version}`);
    setSelectedId(res.data.id);
    await refresh();
  };

  const handleArchive = async () => {
    if (!selected) return;
    const res = await archiveWorkflowAction(selected.id);
    if (!res.ok) return setError(res.error);
    notify('Workflow archivé');
    await refresh();
  };

  const handleAddStep = async () => {
    if (!selected || selected.status !== 'DRAFT') return;
    const code = prompt('Code étape', 'NOUVELLE_ETAPE');
    const label = prompt('Libellé', 'Nouvelle étape');
    if (!code || !label) return;
    const res = await upsertWorkflowStepAction(selected.id, {
      code,
      label,
      stepType: 'TASK',
      sortOrder: (selected.steps.at(-1)?.sortOrder ?? 0) + 10,
      isInitial: selected.steps.length === 0,
      isTerminal: false,
      config: {},
    });
    if (!res.ok) return setError(res.error);
    await refresh();
  };

  const handleDeleteStep = async (stepId: string) => {
    if (!confirm('Supprimer cette étape ?')) return;
    const res = await deleteWorkflowStepAction(stepId);
    if (!res.ok) return setError(res.error);
    await refresh();
  };

  const handleAddTransition = async () => {
    if (!selected || selected.status !== 'DRAFT' || selected.steps.length < 2) return;
    const from = selected.steps[0];
    const to = selected.steps[1];
    const actionCode = prompt('Code action', 'ACTION_CUSTOM');
    const label = prompt('Libellé action', 'Action');
    if (!actionCode || !label) return;
    const res = await upsertWorkflowTransitionAction(selected.id, {
      fromStepId: from.id,
      toStepId: to.id,
      actionCode,
      label,
      requiresReason: false,
      sideEffects: [],
      sortOrder: selected.transitions.length + 1,
    });
    if (!res.ok) return setError(res.error);
    await refresh();
  };

  const handleDeleteTransition = async (id: string) => {
    if (!confirm('Supprimer cette transition ?')) return;
    const res = await deleteWorkflowTransitionAction(id);
    if (!res.ok) return setError(res.error);
    await refresh();
  };

  const handleSaveType = async (t: (typeof types)[0]) => {
    const res = await saveCourierTypeAction({
      id: t.id,
      code: t.code,
      name: t.name,
      defaultPriority: t.defaultPriority,
      defaultWorkflowId: t.defaultWorkflowId,
      defaultInstructions: t.defaultInstructions,
      defaultUnits: t.defaultUnits,
      active: t.active,
    });
    if (!res.ok) return setError(res.error);
    notify('Type enregistré');
    await refresh();
  };

  const handleSaveInstruction = async (inst: (typeof instructions)[0]) => {
    const res = await saveInstructionAction(inst);
    if (!res.ok) return setError(res.error);
    notify('Consigne enregistrée');
    await refresh();
  };

  return (
    <div className="space-y-4 text-xs">
      <div className={`${sections.length === 1 ? 'hidden' : 'flex'} flex-wrap gap-2 border-b border-slate-100 pb-3`}>
        {(
          [
            ['CIRCUITS', 'Circuits'],
            ['TYPES', 'Types de courrier'],
            ['CONSIGNES', 'Consignes'],
          ] as const
        ).filter(([key]) => sections.includes(key)).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSubTab(key)}
            className={`px-3 py-1.5 rounded-xl font-bold ${
              subTab === key
                ? 'bg-[rgb(79,70,229)] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl">{error}</div>
      )}
      {message && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-xl">
          {message}
        </div>
      )}

      {subTab === 'CIRCUITS' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 flex items-center gap-1">
                <GitMerge className="w-3.5 h-3.5" /> Circuits
              </span>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => void handleCreateDraft()}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100"
                  title="Nouveau brouillon"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="space-y-1 max-h-96 overflow-y-auto">
              {templates.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full text-left p-2.5 rounded-xl border ${
                    selectedId === t.id
                      ? 'bg-indigo-50 border-indigo-200'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-semibold text-slate-900">{t.name}</div>
                  <div className="font-mono text-[10px] text-slate-500">
                    {t.code} · v{t.version} · {t.status}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
            {!selected ? (
              <p className="text-slate-500">Sélectionnez un circuit.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{selected.name}</h3>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {selected.code} · version {selected.version} · {selected.status}
                    </p>
                    {selected.description && (
                      <p className="text-[11px] text-slate-600 mt-1">{selected.description}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => void handleDuplicate()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-semibold"
                      >
                        <Copy className="w-3.5 h-3.5" /> Nouvelle version
                      </button>
                    )}
                    {canPublish && selected.status === 'DRAFT' && (
                      <button
                        type="button"
                        onClick={() => void handlePublish()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[rgb(79,70,229)] text-white font-semibold"
                      >
                        <Send className="w-3.5 h-3.5" /> Publier
                      </button>
                    )}
                    {canEdit && selected.status === 'PUBLISHED' && (
                      <button
                        type="button"
                        onClick={() => void handleArchive()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-amber-200 text-amber-800 bg-amber-50 font-semibold"
                      >
                        <Archive className="w-3.5 h-3.5" /> Archiver
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-slate-800">Étapes</span>
                    {canEdit && selected.status === 'DRAFT' && (
                      <button
                        type="button"
                        onClick={() => void handleAddStep()}
                        className="text-[rgb(79,70,229)] font-semibold inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Ajouter
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {[...selected.steps]
                      .sort((a, b) => a.sortOrder - b.sortOrder)
                      .map((s: WorkflowStep) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100"
                        >
                          <div>
                            <span className="font-semibold text-slate-900">{s.label}</span>
                            <span className="ml-2 font-mono text-[10px] text-slate-500">
                              {s.code} · {s.stepType}
                              {s.isInitial ? ' · initial' : ''}
                              {s.isTerminal ? ' · terminal' : ''}
                            </span>
                          </div>
                          {canEdit && selected.status === 'DRAFT' && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteStep(s.id)}
                              className="p-1 text-red-500 hover:bg-red-50 rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-slate-800">Transitions</span>
                    {canEdit && selected.status === 'DRAFT' && (
                      <button
                        type="button"
                        onClick={() => void handleAddTransition()}
                        className="text-[rgb(79,70,229)] font-semibold inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Ajouter
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {selected.transitions.map((tr: WorkflowTransition) => {
                      const from = selected.steps.find((s) => s.id === tr.fromStepId);
                      const to = selected.steps.find((s) => s.id === tr.toStepId);
                      return (
                        <div
                          key={tr.id}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-indigo-50/50 border border-indigo-100"
                        >
                          <div>
                            <span className="font-semibold">{tr.label}</span>
                            <div className="font-mono text-[10px] text-slate-600">
                              {tr.actionCode} · {from?.code} → {to?.code}
                              {tr.requiredPermission ? ` · ${tr.requiredPermission}` : ''}
                            </div>
                          </div>
                          {canEdit && selected.status === 'DRAFT' && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteTransition(tr.id)}
                              className="p-1 text-red-500 hover:bg-red-50 rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {selected.status !== 'DRAFT' && (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-100 rounded-xl p-2.5">
                    Workflow publié ou archivé : non modifiable. Dupliquez en nouvelle version pour
                    éditer.
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {subTab === 'TYPES' && (
        <div className="space-y-3">
          {types.map((t) => (
            <div
              key={t.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
            >
              <div>
                <label className="text-[10px] font-bold text-slate-500">Nom</label>
                <input
                  className="w-full mt-1 p-2 rounded-xl border border-slate-200 bg-slate-50"
                  value={t.name}
                  onChange={(e) =>
                    setTypes((prev) =>
                      prev.map((x) => (x.id === t.id ? { ...x, name: e.target.value } : x))
                    )
                  }
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500">Code</label>
                <input
                  className="w-full mt-1 p-2 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                  value={t.code}
                  onChange={(e) =>
                    setTypes((prev) =>
                      prev.map((x) => (x.id === t.id ? { ...x, code: e.target.value } : x))
                    )
                  }
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500">Workflow publié</label>
                <select
                  className="w-full mt-1 p-2 rounded-xl border border-slate-200 bg-slate-50"
                  value={t.defaultWorkflowId ?? ''}
                  onChange={(e) =>
                    setTypes((prev) =>
                      prev.map((x) =>
                        x.id === t.id ? { ...x, defaultWorkflowId: e.target.value || undefined } : x
                      )
                    )
                  }
                >
                  <option value="">—</option>
                  {templates
                    .filter((w) => w.status === 'PUBLISHED')
                    .map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} (v{w.version})
                      </option>
                    ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => void handleSaveType(t)}
                className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[rgb(79,70,229)] text-white font-bold"
              >
                <Save className="w-3.5 h-3.5" /> Enregistrer
              </button>
            </div>
          ))}
        </div>
      )}

      {subTab === 'CONSIGNES' && (
        <div className="space-y-2">
          {instructions.map((inst) => (
            <div
              key={inst.code}
              className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-xl p-3"
            >
              <span className="font-mono text-[10px] text-slate-500 w-40 shrink-0">{inst.code}</span>
              <input
                className="flex-1 min-w-[160px] p-2 rounded-xl border border-slate-200 bg-slate-50"
                value={inst.label}
                onChange={(e) =>
                  setInstructions((prev) =>
                    prev.map((x) =>
                      x.code === inst.code ? { ...x, label: e.target.value } : x
                    )
                  )
                }
              />
              <span className="text-[10px] font-semibold text-slate-500">{inst.category}</span>
              <button
                type="button"
                onClick={() => void handleSaveInstruction(inst)}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 font-semibold inline-flex items-center gap-1"
              >
                <Save className="w-3.5 h-3.5" /> Sauver
              </button>
            </div>
          ))}
          <p className="text-[11px] text-slate-500 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5" /> Les consignes alimentent la fiche d&apos;examen
            Directrice.
          </p>
        </div>
      )}
    </div>
  );
}

void STEP_TYPES;
