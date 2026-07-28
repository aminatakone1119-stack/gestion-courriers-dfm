'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { DfmStore } from '@/lib/mock-store';
import { Assignment, Courier, UserProfile } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PriorityBadge } from '@/components/ui/PriorityBadge';
import { FicheInstructionTag } from '@/components/ui/FicheInstructionTag';
import {
  CheckSquare,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Building2,
  Upload,
  Send,
  XCircle
} from 'lucide-react';

export default function AffectationsPage() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [activeTab, setActiveTab] = useState<'A_ACCUSER' | 'EN_COURS' | 'TERMINEE'>('A_ACCUSER');

  // Active modal state for completion or error report
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(null);
  const [completionNotes, setCompletionNotes] = useState('');
  const [proofFileName, setProofFileName] = useState('Fiche_Traitement_Finalisee.pdf');
  const [errorNotes, setErrorNotes] = useState('');
  const [showErrorModal, setShowErrorModal] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentUser(DfmStore.getCurrentUser());
      setCouriers(DfmStore.getCouriers());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  if (!currentUser) return null;

  // Extract assignments for current user's unit
  const myAssignments: { courier: Courier; assignment: Assignment }[] = [];
  couriers.forEach((c) => {
    c.assignments.forEach((ass) => {
      // Show if assignment belongs to user's unit or user is admin/chef
      if (
        ass.unitId === currentUser.unitId ||
        currentUser.roleCode === 'SUPER_ADMIN' ||
        currentUser.roleCode === 'DIRECTRICE' ||
        currentUser.roleCode === 'SECRETAIRE_COURRIER'
      ) {
        myAssignments.push({ courier: c, assignment: ass });
      }
    });
  });

  const pendingAck = myAssignments.filter(x => x.assignment.status === 'ASSIGNEE');
  const inProgress = myAssignments.filter(x => x.assignment.status === 'RECUE' || x.assignment.status === 'EN_COURS');
  const completed = myAssignments.filter(x => x.assignment.status === 'TERMINEE');

  const handleAcknowledge = (assignmentId: string) => {
    try {
      DfmStore.acknowledgeAssignment(assignmentId, 'EN_COURS');
      setCouriers(DfmStore.getCouriers());
      alert('Accusé de réception et prise en charge confirmés !');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleReportError = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignmentId || !errorNotes.trim()) return;

    try {
      DfmStore.acknowledgeAssignment(selectedAssignmentId, 'REJETEE_ERREUR', errorNotes);
      setCouriers(DfmStore.getCouriers());
      setShowErrorModal(false);
      setSelectedAssignmentId(null);
      setErrorNotes('');
      alert('Signalement d\'erreur d\'affectation transmis au Secrétariat.');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCompleteTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignmentId || !completionNotes.trim()) return;

    try {
      DfmStore.completeAssignment(selectedAssignmentId, completionNotes, proofFileName);
      setCouriers(DfmStore.getCouriers());
      setSelectedAssignmentId(null);
      setCompletionNotes('');
      alert('Traitement finalisé avec succès !');
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
        <div>
          <div className="flex items-center space-x-2 text-slate-500 text-xs font-medium">
            <Building2 className="w-4 h-4 text-amber-600" />
            <span>Unité Administrative : <strong className="text-slate-800">{currentUser.unitId}</strong></span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight mt-1">
            Traitement & Suivi des Affectations ({myAssignments.length})
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Espace d&apos;accusé de réception, exécution des consignes et transmission des preuves.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-2 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('A_ACCUSER')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'A_ACCUSER'
              ? 'bg-amber-500 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          À Accuser Réception ({pendingAck.length})
        </button>

        <button
          onClick={() => setActiveTab('EN_COURS')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'EN_COURS'
              ? 'bg-[#6971B0] text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          En Traitement ({inProgress.length})
        </button>

        <button
          onClick={() => setActiveTab('TERMINEE')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'TERMINEE'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          Traitement Terminé ({completed.length})
        </button>
      </div>

      {/* List content */}
      <div className="space-y-4">
        {activeTab === 'A_ACCUSER' && (
          pendingAck.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
              Aucune affectation en attente d&apos;accusé de réception pour votre unité.
            </div>
          ) : (
            pendingAck.map(({ courier, assignment }) => (
              <div key={assignment.id} className="bg-white p-5 rounded-2xl border border-amber-200 shadow-2xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <span className="font-mono font-bold text-xs text-amber-900 bg-amber-50 px-2.5 py-1 rounded-lg">
                      {courier.internalNumber}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 mt-1">{courier.sender}</h3>
                  </div>
                  <PriorityBadge priority={courier.priority} />
                </div>

                <div className="text-xs space-y-2">
                  <p className="text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <strong>Objet:</strong> {courier.subject}
                  </p>

                  {courier.decisions.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-bold text-slate-400">Consignes transmises:</span>
                      <div className="flex flex-wrap">
                        {courier.decisions[0].instructions.map(inst => (
                          <FicheInstructionTag key={inst} code={inst} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end space-x-3 pt-2">
                  <button
                    onClick={() => {
                      setSelectedAssignmentId(assignment.id);
                      setShowErrorModal(true);
                    }}
                    className="px-3 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold transition-colors"
                  >
                    Signaler Erreur Affectation
                  </button>

                  <button
                    onClick={() => handleAcknowledge(assignment.id)}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-md transition-all flex items-center space-x-1.5"
                  >
                    <CheckSquare className="w-4 h-4" />
                    <span>Accuser Réception & Démarrer</span>
                  </button>
                </div>
              </div>
            ))
          )
        )}

        {activeTab === 'EN_COURS' && (
          inProgress.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
              Aucun courrier actuellement en cours d&apos;exécution dans votre unité.
            </div>
          ) : (
            inProgress.map(({ courier, assignment }) => (
              <div key={assignment.id} className="bg-white p-5 rounded-2xl border border-indigo-200 shadow-2xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <span className="font-mono font-bold text-xs text-indigo-900 bg-indigo-50 px-2.5 py-1 rounded-lg">
                      {courier.internalNumber}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 mt-1">{courier.sender}</h3>
                  </div>
                  <span className="text-[11px] text-indigo-600 font-semibold bg-indigo-50 px-2.5 py-1 rounded-full">
                    Pris en charge par {assignment.acknowledgedBy || 'L\'unité'}
                  </span>
                </div>

                <div className="text-xs space-y-2">
                  <p className="text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <strong>Objet:</strong> {courier.subject}
                  </p>
                </div>

                {/* Complete Form Inline or Button */}
                {selectedAssignmentId === assignment.id ? (
                  <form onSubmit={handleCompleteTask} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3 text-xs">
                    <span className="font-bold text-slate-900 block">Formulaire de Clôture du Traitement</span>
                    <textarea
                      required
                      rows={2}
                      value={completionNotes}
                      onChange={(e) => setCompletionNotes(e.target.value)}
                      placeholder="Indiquez la suite donnée, le compte-rendu ou la réponse rédigée..."
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs"
                    />

                    <div className="flex items-center space-x-2">
                      <FileText className="w-4 h-4 text-pink-500" />
                      <input
                        type="text"
                        value={proofFileName}
                        onChange={(e) => setProofFileName(e.target.value)}
                        placeholder="Nom du document de preuve / réponse..."
                        className="flex-1 p-2 bg-white border border-slate-300 rounded-lg text-xs"
                      />
                    </div>

                    <div className="flex items-center justify-end space-x-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedAssignmentId(null)}
                        className="px-3 py-1.5 rounded-lg border text-slate-600 hover:bg-slate-200"
                      >
                        Annuler
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white font-bold shadow-xs hover:bg-emerald-700"
                      >
                        Finaliser la Tâche
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-center justify-end pt-2">
                    <button
                      onClick={() => setSelectedAssignmentId(assignment.id)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition-all flex items-center space-x-1.5"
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
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
              Aucun historique de traitement finalisé pour le moment.
            </div>
          ) : (
            completed.map(({ courier, assignment }) => (
              <div key={assignment.id} className="bg-white p-5 rounded-2xl border border-emerald-100 shadow-2xs space-y-2 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="font-mono font-bold text-slate-900">{courier.internalNumber}</span>
                  <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">
                    Terminé le {assignment.completedAt?.split('T')[0]}
                  </span>
                </div>
                <p className="text-slate-800 font-medium">{courier.subject}</p>
                <p className="text-slate-600 italic bg-slate-50 p-2 rounded">&quot;{assignment.notes}&quot;</p>
              </div>
            ))
          )
        )}
      </div>

      {/* Modal for reporting assignment error */}
      {showErrorModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handleReportError} className="bg-white rounded-2xl p-6 max-w-md w-full space-y-4 shadow-xl text-xs">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              <span>Signaler une Erreur d&apos;Affectation</span>
            </h3>
            <p className="text-slate-600">
              Précisez la raison pour laquelle votre unité n&apos;est pas compétente pour ce courrier afin de le retourner au Secrétariat.
            </p>
            <textarea
              required
              rows={3}
              value={errorNotes}
              onChange={(e) => setErrorNotes(e.target.value)}
              placeholder="Expliquez la raison ou proposez l'unité compétente..."
              className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-red-500"
            />
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowErrorModal(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 font-semibold"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold shadow-md"
              >
                Transmettre le Signalement
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
