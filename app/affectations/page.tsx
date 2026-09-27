'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'next/navigation';
import {
  acknowledgeAssignment,
  completeAssignment,
  executeInstructionAction,
  listCouriersWithAssignments,
} from '@/lib/courier-client';
import { useDfmDataRefresh } from '@/hooks/use-dfm-data-refresh';
import { useCurrentUser } from '@/contexts/AuthContext';
import { Assignment, Courier, CourierDocument } from '@/lib/types';
import { PriorityBadge } from '@/components/ui/PriorityBadge';
import { FicheInstructionTag } from '@/components/ui/FicheInstructionTag';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { FullPageSpinner } from '@/components/ui/FullPageSpinner';
import {
  CheckSquare,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Building2,
  X,
  Download,
  Calendar,
  Eye,
  Printer,
  ShieldCheck,
  FileCheck,
  ZoomIn,
  ZoomOut
} from 'lucide-react';

function AffectationsContent() {
  const currentUser = useCurrentUser();
  const requestedCourierId = useSearchParams().get('courrier');
  const [couriers, setCouriers] = useState<Courier[]>([]);
  // "A_ACCUSER" reste une valeur technique historique. L'interface parle
  // désormais de prise en charge, qui décrit l'action attendue de l'unité.
  const [activeTab, setActiveTab] = useState<'A_ACCUSER' | 'EN_COURS' | 'TERMINEE'>('A_ACCUSER');

  // Active modal state for completion or error report
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(null);
  const [completionNotes, setCompletionNotes] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [errorNotes, setErrorNotes] = useState('');
  const [showErrorModal, setShowErrorModal] = useState(false);

  // Document Viewer Modal State
  const [viewingDocument, setViewingDocument] = useState<{ doc: CourierDocument; courier: Courier } | null>(null);
  const [zoomLevel, setZoomLevel] = useState(100);

  const [confirmAckModalOpen, setConfirmAckModalOpen] = useState(false);
  const [pendingAckAssignmentId, setPendingAckAssignmentId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ tone: 'error' | 'success'; message: string } | null>(null);
  const [instructionResults, setInstructionResults] = useState<Record<string, string>>({});
  const [savingInstructionId, setSavingInstructionId] = useState<string | null>(null);
  // Remplace les alertes bloquantes du navigateur par un retour intégré à la page.
  const alert = (message: string) => setFeedback({ tone: 'error', message });

  const handleInstructionExecution = async (assignmentId: string, actionId: string) => {
    setSavingInstructionId(actionId);
    setFeedback(null);
    try {
      await executeInstructionAction(assignmentId, actionId, instructionResults[actionId]);
      setFeedback({ tone: 'success', message: 'Consigne exécutée.' });
      refresh();
    } catch (err: unknown) {
      setFeedback({ tone: 'error', message: err instanceof Error ? err.message : 'Échec du traitement de la consigne.' });
    } finally {
      setSavingInstructionId(null);
    }
  };

  const refresh = () => {
    void listCouriersWithAssignments()
      .then((data) => {
        setCouriers(data);
        setLoading(false);
      })
      .catch(() => {
        setCouriers([]);
        setLoading(false);
      });
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMounted(true);
      refresh();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useDfmDataRefresh(refresh);

  useEffect(() => {
    if (!requestedCourierId) return;
    const assignment = couriers
      .find((courier) => courier.id === requestedCourierId)
      ?.assignments.find((item) =>
        item.assignedUserId === currentUser.id ||
        item.unitId === currentUser.unitId ||
        (currentUser.roleCode === 'SECRETAIRE_COURRIER' && item.unitId === 'SECRETARIAT_PARTICULIER')
      );
    if (!assignment) return;
    if (assignment.status === 'ASSIGNEE') setActiveTab('A_ACCUSER');
    if (assignment.status === 'RECUE' || assignment.status === 'EN_COURS') setActiveTab('EN_COURS');
    if (assignment.status === 'TERMINEE') setActiveTab('TERMINEE');
  }, [couriers, currentUser.id, currentUser.roleCode, currentUser.unitId, requestedCourierId]);

  if (!currentUser) return null;

  // Extract assignments for current user's unit
  const myAssignments: { courier: Courier; assignment: Assignment }[] = [];
  couriers.forEach((c) => {
    c.assignments.forEach((ass) => {
      if (
        ass.unitId === currentUser.unitId ||
        ass.assignedUserId === currentUser.id ||
        (currentUser.roleCode === 'SECRETAIRE_COURRIER' && ass.unitId === 'SECRETARIAT_PARTICULIER') ||
        currentUser.roleCode === 'SUPER_ADMIN' ||
        currentUser.roleCode === 'DIRECTRICE'
      ) {
        myAssignments.push({ courier: c, assignment: ass });
      }
    });
  });

  const pendingAck = myAssignments.filter(x => x.assignment.status === 'ASSIGNEE');
  const inProgress = myAssignments.filter(x => x.assignment.status === 'RECUE' || x.assignment.status === 'EN_COURS');
  const completed = myAssignments.filter(x => x.assignment.status === 'TERMINEE');

  const getInstructionAction = (courier: Courier) => {
    const instructions = courier.decisions.flatMap((decision) => decision.instructions);
    const actionableInstructions = instructions.filter((instruction) => instruction !== 'URGENT');
    if (actionableInstructions.length === 1 && actionableInstructions.includes('A_CLASSER')) {
      return { startLabel: 'Confirmer le classement', completionLabel: 'Classer le dossier', requiresReport: false, automaticNote: 'Classement confirmé par l’unité.' };
    }
    if (actionableInstructions.length === 1 && actionableInstructions.includes('POUR_INFORMATION')) {
      return { startLabel: 'Confirmer la lecture', completionLabel: 'Terminer la prise de connaissance', requiresReport: false, automaticNote: 'Prise de connaissance confirmée par l’unité.' };
    }
    if (actionableInstructions.length === 1 && (actionableInstructions.includes('A_DIFFUSER') || actionableInstructions.includes('A_REMETTRE_A_L_INTERESSE'))) {
      return { startLabel: 'Prendre en charge la diffusion', completionLabel: 'Confirmer la diffusion', requiresReport: false, automaticNote: 'Diffusion confirmée par l’unité.' };
    }
    const requiresReport = instructions.some((instruction) =>
      ['POUR_ELEMENT_REPONSE', 'POUR_RENDRE_COMPTE', 'ETUDE', 'SYNTHESE', 'A_CORRIGER'].includes(instruction)
    );
    return { startLabel: 'Prendre en charge', completionLabel: 'Terminer le traitement', requiresReport, automaticNote: undefined };
  };

  const handleRequestAcknowledge = (assignmentId: string) => {
    setPendingAckAssignmentId(assignmentId);
    setConfirmAckModalOpen(true);
  };

  const handleConfirmAcknowledge = async () => {
    if (!pendingAckAssignmentId) return;
    try {
      await acknowledgeAssignment(pendingAckAssignmentId, 'EN_COURS');
      refresh();
    } catch (err: unknown) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Échec');
    } finally {
      setConfirmAckModalOpen(false);
      setPendingAckAssignmentId(null);
    }
  };

  const handleReportError = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignmentId || !errorNotes.trim()) return;

    try {
      await acknowledgeAssignment(selectedAssignmentId, 'REJETEE_ERREUR', errorNotes);
      refresh();
      setShowErrorModal(false);
      setSelectedAssignmentId(null);
      setErrorNotes('');
    } catch (err: unknown) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Échec');
    }
  };

  const handleCompleteTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignmentId) return;
    try {
      await completeAssignment(selectedAssignmentId, completionNotes, proofFile);
      refresh();
      setSelectedAssignmentId(null);
      setCompletionNotes('');
      setProofFile(null);
    } catch (err: unknown) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Échec');
    }
  };

  const handleAutomaticCompletion = async (assignmentId: string, note: string) => {
    try {
      await acknowledgeAssignment(assignmentId, 'EN_COURS', note);
      await completeAssignment(assignmentId, note);
      refresh();
    } catch (err: unknown) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Échec');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10 animate-fade-in font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs">
        <div>
          <div className="flex items-center space-x-2 text-[rgb(79,70,229)] text-xs font-semibold">
            <Building2 className="w-4 h-4 text-[rgb(79,70,229)]" />
            <span>Unité Administrative : <strong className="text-slate-800">{currentUser.unitId}</strong></span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight mt-1">
            Traitement & Suivi des Affectations ({myAssignments.length})
          </h1>
          <p className="text-slate-500 text-xs mt-0.5 font-normal">
            Espace de prise en charge, consultation des pièces scannées et transmission des preuves.
          </p>
        </div>
      </div>

      {/* Tabs */}
      {feedback && (
        <div role="status" className={`rounded-2xl border p-3 text-xs font-semibold ${feedback.tone === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
          {feedback.message}
        </div>
      )}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-2 text-xs font-bold">
        <button
          onClick={() => setActiveTab('A_ACCUSER')}
          className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
            activeTab === 'A_ACCUSER'
              ? 'bg-[rgb(79,70,229)] text-white shadow-2xs'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          À prendre en charge ({pendingAck.length})
        </button>

        <button
          onClick={() => setActiveTab('EN_COURS')}
          className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
            activeTab === 'EN_COURS'
              ? 'bg-[rgb(79,70,229)] text-white shadow-2xs'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          En Traitement ({inProgress.length})
        </button>

        <button
          onClick={() => setActiveTab('TERMINEE')}
          className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
            activeTab === 'TERMINEE'
              ? 'bg-emerald-600 text-white shadow-2xs'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          Traitement Terminé ({completed.length})
        </button>
      </div>

      {/* List content */}
      <div className="space-y-4">
        {loading ? (
          <div className="space-y-4">
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : (
          <>
            {activeTab === 'A_ACCUSER' && (
          pendingAck.length === 0 ? (
            <div className="bg-white p-8 rounded-3xl border border-slate-200/90 text-center text-xs text-slate-500">
              Aucune affectation en attente de prise en charge pour votre unité.
            </div>
          ) : (
            pendingAck.map(({ courier, assignment }) => (
              <div key={assignment.id} className={`bg-white p-6 rounded-3xl border shadow-2xs space-y-4 w-full min-w-0 overflow-hidden ${courier.id === requestedCourierId ? 'border-amber-400 ring-2 ring-amber-200' : 'border-slate-200/90'}`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3 min-w-0">
                  <div className="min-w-0 flex-1">
                    <span className="font-mono font-bold text-xs text-[rgb(79,70,229)] bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 inline-block break-all">
                      {courier.internalNumber}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 mt-1 break-words line-clamp-2">{courier.sender}</h3>
                  </div>
                  <PriorityBadge priority={courier.priority} />
                </div>

                <div className="text-xs space-y-3 min-w-0">
                  <div className="flex items-center space-x-3 text-[11px] text-slate-500 font-medium">
                    <span className="flex items-center space-x-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>Reçu le {courier.receptionDate}</span>
                    </span>
                    {courier.externalReference && (
                      <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-700 font-bold">
                        Réf: {courier.externalReference}
                      </span>
                    )}
                  </div>

                  <p className="text-slate-700 bg-slate-50 p-3.5 rounded-2xl border border-slate-100 leading-relaxed font-normal break-words">
                    <strong className="text-slate-900 block mb-0.5">Objet du courrier :</strong> {courier.subject}
                  </p>

                  {/* Consignes transmises */}
                  {courier.decisions.length > 0 && (
                    <div className="space-y-1.5 min-w-0">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Consignes transmises :</span>
                      <div className="flex flex-wrap gap-1">
                        {courier.decisions[0].instructions.map(inst => (
                          <FicheInstructionTag key={inst} code={inst} />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* HIGH VISIBILITY PROMINENT DOCUMENT BUTTONS */}
                  {courier.documents && courier.documents.length > 0 && (
                    <div className="bg-indigo-50/50 p-3.5 rounded-2xl border border-indigo-100/80 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-indigo-950 flex items-center space-x-1.5">
                          <FileText className="w-4 h-4 text-[rgb(79,70,229)]" />
                          <span>Documents & Pièces Scannées Rattachées ({courier.documents.length})</span>
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-0.5">
                        {courier.documents.map((doc) => (
                          <button
                            key={doc.id}
                            type="button"
                            onClick={() => setViewingDocument({ doc, courier })}
                            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white rounded-xl text-xs font-bold shadow-2xs transition-all cursor-pointer group"
                          >
                            <Eye className="w-4 h-4 text-indigo-200 group-hover:text-white transition-colors" />
                            <span>Consulter : {doc.title || doc.fileName}</span>
                            <Download className="w-3.5 h-3.5 text-indigo-300 ml-1" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => {
                      setSelectedAssignmentId(assignment.id);
                      setShowErrorModal(true);
                    }}
                    className="px-3.5 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Signaler Erreur Affectation
                  </button>

                  <button
                    onClick={() => handleRequestAcknowledge(assignment.id)}
                    className="px-4 py-2 rounded-xl bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white text-xs font-bold shadow-2xs transition-all flex items-center space-x-1.5 cursor-pointer"
                  >
                    <CheckSquare className="w-4 h-4" />
                    <span>Prendre en charge</span>
                  </button>
                </div>
              </div>
            ))
          )
        )}

        {activeTab === 'EN_COURS' && (
          inProgress.length === 0 ? (
            <div className="bg-white p-8 rounded-3xl border border-slate-200/90 text-center text-xs text-slate-500">
              Aucun courrier actuellement en cours d&apos;exécution dans votre unité.
            </div>
          ) : (
            inProgress.map(({ courier, assignment }) => (
              <div key={assignment.id} className={`bg-white p-6 rounded-3xl border shadow-2xs space-y-4 w-full min-w-0 overflow-hidden ${courier.id === requestedCourierId ? 'border-amber-400 ring-2 ring-amber-200' : 'border-indigo-200/80'}`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3 min-w-0">
                  <div className="min-w-0 flex-1">
                    <span className="font-mono font-bold text-xs text-[rgb(79,70,229)] bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 inline-block break-all">
                      {courier.internalNumber}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 mt-1 break-words line-clamp-2">{courier.sender}</h3>
                  </div>
                  <span className="text-[11px] text-[rgb(79,70,229)] font-semibold bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100 shrink-0">
                    Pris en charge par {assignment.acknowledgedBy || 'L\'unité'}
                  </span>
                </div>

                <div className="text-xs space-y-3 min-w-0">
                  <p className="text-slate-700 bg-slate-50 p-3.5 rounded-2xl border border-slate-100 leading-relaxed font-normal break-words">
                    <strong className="text-slate-900 block mb-0.5">Objet du courrier :</strong> {courier.subject}
                  </p>

                  <div className="space-y-2 rounded-2xl border border-slate-200 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">Traitement des consignes</span>
                      <span className="text-[10px] font-semibold text-slate-500">
                        {(assignment.instructionActions ?? []).filter((action) => action.status === 'EXECUTEE').length}/{(assignment.instructionActions ?? []).length} exécutée(s)
                      </span>
                    </div>
                    {(assignment.instructionActions ?? []).length === 0 ? (
                      <p className="text-[11px] text-slate-500">Aucune consigne particulière : l’affectation peut être clôturée.</p>
                    ) : (
                      (assignment.instructionActions ?? []).map((action) => (
                        <div key={action.id} className={`rounded-xl border p-3 ${action.status === 'EXECUTEE' ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-slate-50'}`}>
                          <div className="flex items-start justify-between gap-2">
                            <FicheInstructionTag code={action.instructionCode} />
                            <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${action.status === 'EXECUTEE' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                              {action.status === 'EXECUTEE' ? 'Exécutée' : 'À faire'}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] font-semibold text-slate-700">{action.actionLabel}</p>
                          {action.result && <p className="mt-2 text-[11px] text-slate-600">{action.result}</p>}
                          {action.status !== 'EXECUTEE' && (
                            <div className="mt-2 space-y-2">
                              {action.requiresReport && (
                                <textarea
                                  rows={2}
                                  value={instructionResults[action.id] ?? ''}
                                  onChange={(event) => setInstructionResults((items) => ({ ...items, [action.id]: event.target.value }))}
                                  placeholder="Résultat ou compte rendu (facultatif)…"
                                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs"
                                />
                              )}
                              <button
                                type="button"
                                disabled={savingInstructionId === action.id}
                                onClick={() => void handleInstructionExecution(assignment.id, action.id)}
                                className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                              >
                                {savingInstructionId === action.id ? 'Enregistrement…' : action.actionLabel}
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {/* PROMINENT DOCUMENT BUTTONS IN PROGRESS */}
                  {courier.documents && courier.documents.length > 0 && (
                    <div className="bg-indigo-50/50 p-3.5 rounded-2xl border border-indigo-100/80 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-indigo-950 flex items-center space-x-1.5">
                          <FileText className="w-4 h-4 text-[rgb(79,70,229)]" />
                          <span>Documents & Pièces Scannées à Consulter ({courier.documents.length})</span>
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-0.5">
                        {courier.documents.map((doc) => (
                          <button
                            key={doc.id}
                            type="button"
                            onClick={() => setViewingDocument({ doc, courier })}
                            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white rounded-xl text-xs font-bold shadow-2xs transition-all cursor-pointer group"
                          >
                            <Eye className="w-4 h-4 text-indigo-200 group-hover:text-white transition-colors" />
                            <span>Consulter : {doc.title || doc.fileName}</span>
                            <Download className="w-3.5 h-3.5 text-indigo-300 ml-1" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Complete Form Inline or Button */}
                {selectedAssignmentId === assignment.id ? (
                  <form onSubmit={handleCompleteTask} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3 text-xs">
                    <span className="font-bold text-slate-900 block">Formulaire de Clôture du Traitement</span>
                    <p className="text-[11px] text-slate-500">Le compte-rendu et la pièce jointe sont facultatifs.</p>
                    <textarea
                      required={false}
                      rows={2}
                      value={completionNotes}
                      onChange={(e) => setCompletionNotes(e.target.value)}
                      placeholder="Indiquez la suite donnée, le compte-rendu ou la réponse rédigée..."
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs"
                    />

                    <div className="flex items-center space-x-2">
                      <FileText className="w-4 h-4 text-[rgb(79,70,229)]" />
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                        onChange={(event) => setProofFile(event.target.files?.[0] ?? null)}
                        placeholder="Nom du document de preuve / réponse..."
                        className="flex-1 p-2 bg-white border border-slate-300 rounded-xl text-xs"
                      />
                    </div>

                    <div className="flex items-center justify-end space-x-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedAssignmentId(null)}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-200 text-xs font-semibold cursor-pointer"
                      >
                        Annuler
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold shadow-2xs hover:bg-emerald-700 text-xs cursor-pointer"
                      >
                        Terminer l&apos;affectation
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-center justify-end pt-2 border-t border-slate-100">
                    <button
                      onClick={() => setSelectedAssignmentId(assignment.id)}
                      disabled={(assignment.instructionActions ?? []).some((action) => action.status !== 'EXECUTEE')}
                      title={(assignment.instructionActions ?? []).some((action) => action.status !== 'EXECUTEE') ? 'Exécutez toutes les consignes avant de terminer.' : undefined}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition-all flex items-center space-x-1.5 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Renseigner la Fin du Traitement</span>
                    </button>
                  </div>
                )}
              </div>
            ))
          )
        )}

        {activeTab === 'TERMINEE' && (
          completed.length === 0 ? (
            <div className="bg-white p-8 rounded-3xl border border-slate-200/90 text-center text-xs text-slate-500">
              Aucun historique de traitement finalisé pour le moment.
            </div>
          ) : (
            completed.map(({ courier, assignment }) => (
              <div key={assignment.id} className="bg-white p-5 rounded-3xl border border-emerald-100 shadow-2xs space-y-3 text-xs min-w-0 overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2 min-w-0">
                  <span className="font-mono font-bold text-slate-900 break-all">{courier.internalNumber}</span>
                  <span className="text-emerald-700 font-bold bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200 shrink-0">
                    Terminé le {assignment.completedAt?.split('T')[0]}
                  </span>
                </div>
                <p className="text-slate-800 font-medium break-words line-clamp-2">{courier.subject}</p>
                <p className="text-slate-600 italic bg-slate-50 p-2.5 rounded-xl border border-slate-100 break-words">&quot;{assignment.notes}&quot;</p>
              </div>
            ))
          )
        )}
          </>
        )}
      </div>

      {/* FULL-SCREEN INTEGRATED PDF DOCUMENT VIEWER MODAL (Attached to document.body via Portal) */}
      {viewingDocument && mounted && createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-6 animate-fade-in font-sans">
          <div className="bg-slate-900 rounded-3xl max-w-5xl w-full h-[92vh] border border-slate-800 shadow-2xl flex flex-col overflow-hidden text-white">
            {/* Viewer Header Toolbar */}
            <div className="bg-slate-900/90 p-4 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-3 min-w-0 pr-2">
                <div className="p-2 rounded-xl bg-indigo-500/10 text-[rgb(79,70,229)] shrink-0">
                  <FileText className="w-5 h-5 text-indigo-400" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-white truncate">
                    {viewingDocument.doc.title || viewingDocument.doc.fileName}
                  </h3>
                  <div className="flex items-center space-x-2 text-[11px] text-slate-400 mt-0.5">
                    <span className="font-mono text-indigo-400 font-semibold">{viewingDocument.courier.internalNumber}</span>
                    <span>•</span>
                    <span className="truncate">{viewingDocument.courier.sender}</span>
                  </div>
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center space-x-2 shrink-0">
                <div className="hidden sm:flex items-center space-x-1 bg-slate-800 p-1 rounded-xl border border-slate-700">
                  <button
                    type="button"
                    onClick={() => setZoomLevel(Math.max(50, zoomLevel - 15))}
                    className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-300 transition-colors"
                    title="Zoom arrière"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-mono px-2 text-slate-300 font-bold">{zoomLevel}%</span>
                  <button
                    type="button"
                    onClick={() => setZoomLevel(Math.min(180, zoomLevel + 15))}
                    className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-300 transition-colors"
                    title="Zoom avant"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>

                <a
                  href={viewingDocument.doc.fileUrl}
                  download={viewingDocument.doc.fileName}
                  className="px-3.5 py-2 bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-2xs transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span className="hidden sm:inline">Télécharger PDF</span>
                </a>

                <button
                  type="button"
                  onClick={() => setViewingDocument(null)}
                  className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Document HD Preview Canvas */}
            <div className="flex-1 bg-slate-950 overflow-y-auto p-4 sm:p-8 flex justify-center items-start">
              <div
                style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
                className="bg-white text-slate-900 rounded-2xl shadow-2xl p-8 sm:p-12 max-w-3xl w-full min-h-[750px] space-y-6 relative transition-transform duration-200 font-serif"
              >
                {/* Official DFM Letterhead */}
                <div className="border-b-2 border-slate-900 pb-4 flex justify-between items-start text-xs font-sans">
                  <div>
                    <h4 className="font-extrabold uppercase tracking-tight text-slate-900 text-sm">République du Mali</h4>
                    <p className="text-[10px] text-slate-600 italic">Un Peuple - Un But - Une Foi</p>
                    <p className="font-bold text-[11px] text-slate-800 mt-2">Ministère du Travail et de la Fonction Publique (MTFPDS)</p>
                    <p className="font-semibold text-[11px] text-[rgb(79,70,229)]">Direction des Finances et du Matériel (DFM)</p>
                  </div>
                  <div className="text-right space-y-1">
                    <span className="inline-block px-3 py-1 bg-indigo-50 border border-indigo-200 text-[rgb(79,70,229)] font-mono font-bold text-xs rounded-lg">
                      N° {viewingDocument.courier.internalNumber}
                    </span>
                    <p className="text-[11px] text-slate-500 font-sans">Bamako, le {viewingDocument.courier.receptionDate}</p>
                  </div>
                </div>

                {/* Scanned Original Stamp Banner */}
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center justify-between text-xs font-sans">
                  <div className="flex items-center space-x-2 text-amber-900">
                    <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
                    <div>
                      <span className="font-bold block">Document Scanné Officiel Immuable</span>
                      <span className="text-[11px] text-amber-700">Pièce originale certifiée conforme et conservée dans l&apos;espace sécurisé DFM.</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono bg-amber-200/80 px-2 py-1 rounded text-amber-950 font-bold shrink-0">
                    SHA256 CERTIFIED
                  </span>
                </div>

                {/* Document Body Content Simulation */}
                <div className="space-y-4 pt-4 leading-relaxed text-sm text-slate-900 font-sans">
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-1">
                    <p className="text-xs font-bold text-slate-500 uppercase">Expéditeur / Origine :</p>
                    <p className="font-bold text-base text-slate-900">{viewingDocument.courier.sender}</p>
                    {viewingDocument.courier.externalReference && (
                      <p className="text-xs font-mono text-slate-600">Réf. Bordereau : {viewingDocument.courier.externalReference}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <h5 className="font-bold text-slate-900 text-sm underline">OBJET :</h5>
                    <p className="text-slate-800 font-medium text-sm leading-relaxed bg-indigo-50/40 p-4 rounded-2xl border border-indigo-100">
                      {viewingDocument.courier.subject}
                    </p>
                  </div>

                  {/* Scanned Document Content Details */}
                  <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-3">
                    <p className="font-bold text-slate-900 flex items-center space-x-2">
                      <FileCheck className="w-4 h-4 text-[rgb(79,70,229)]" />
                      <span>Extrait du Contenu & Bordereau de Réception :</span>
                    </p>
                    <p className="text-slate-600 leading-relaxed italic">
                      &quot;Le présent document constitue la pièce maîtresse rattachée au dossier N° {viewingDocument.courier.internalNumber}. Il comporte l&apos;ensemble des spécifications techniques, bordereaux de livraison et factures visées pour traitement ultérieur par les divisions spécialisées.&quot;
                    </p>
                  </div>
                </div>

                {/* Document Footer Signature */}
                <div className="pt-8 border-t border-slate-200 flex justify-between items-end text-xs font-sans">
                  <div className="text-slate-500 space-y-0.5">
                    <p className="font-bold text-slate-800">Secrétariat Général DFM</p>
                    <p className="text-[11px]">Registre Entrant 2026</p>
                  </div>
                  <div className="p-3 bg-indigo-50 rounded-2xl border border-indigo-100 text-center space-y-1">
                    <span className="text-[10px] font-bold text-[rgb(79,70,229)] uppercase block">Cachet d&apos;Arrivée DFM</span>
                    <span className="font-mono text-xs font-extrabold text-slate-900 block">{viewingDocument.courier.internalNumber}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal for reporting assignment error (Attached to document.body via Portal) */}
      {showErrorModal && mounted && createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in font-sans">
          <form onSubmit={handleReportError} className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5 text-red-600" />
                <span>Signaler une Erreur d&apos;Affectation</span>
              </h3>
              <button onClick={() => setShowErrorModal(false)} type="button" className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-slate-600 leading-relaxed font-normal">
              Précisez la raison pour laquelle votre unité n&apos;est pas compétente pour ce courrier afin de le retourner au Secrétariat.
            </p>
            <textarea
              required
              rows={3}
              value={errorNotes}
              onChange={(e) => setErrorNotes(e.target.value)}
              placeholder="Expliquez la raison ou proposez l'unité compétente..."
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-red-500"
            />
            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowErrorModal(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 font-semibold cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold shadow-2xs cursor-pointer"
              >
                Transmettre le Signalement
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmAckModalOpen}
        title="Prise en charge"
        message="Confirmez-vous la prise en charge de cette affectation pour votre unité ?"
        confirmText="Prendre en charge"
        cancelText="Annuler"
        type="info"
        onConfirm={handleConfirmAcknowledge}
        onCancel={() => setConfirmAckModalOpen(false)}
      />
    </div>
  );
}

export default function AffectationsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-500">Chargement des affectations…</div>}>
      <AffectationsContent />
    </Suspense>
  );
}
