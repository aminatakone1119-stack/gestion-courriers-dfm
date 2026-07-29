'use client';

import React, { useCallback, useState } from 'react';
import {
  dispatchOutgoingCourier,
  listIncomingCouriers,
  listOutgoingCouriers,
  registerOutgoingCourier,
  updateOutgoingCourier,
} from '@/lib/courier-client';
import { useCurrentUser } from '@/contexts/AuthContext';
import { useDfmDataRefresh } from '@/hooks/use-dfm-data-refresh';
import { can } from '@/lib/authorization/can';
import { Courier } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Send, FilePlus, Link2, X, AlertCircle, Edit2, Save, Truck } from 'lucide-react';

export default function CourriersSortantsPage() {
  const activeUser = useCurrentUser();
  const [outgoingCouriers, setOutgoingCouriers] = useState<Courier[]>([]);
  const [incomingCouriers, setIncomingCouriers] = useState<Courier[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCourier, setEditingCourier] = useState<Courier | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [recipient, setRecipient] = useState('');
  const [subject, setSubject] = useState('');
  const [linkedCourierId, setLinkedCourierId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [dispatchId, setDispatchId] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setLoading(true);
    void Promise.all([listOutgoingCouriers(), listIncomingCouriers()])
      .then(([out, inc]) => {
        setOutgoingCouriers(out);
        setIncomingCouriers(inc);
      })
      .catch(() => {
        setOutgoingCouriers([]);
        setIncomingCouriers([]);
      })
      .finally(() => setLoading(false));
  }, []);

  useDfmDataRefresh(refresh);

  const canCreate = can(activeUser, 'courrier.sortant.creer');
  const canDispatch = can(activeUser, 'courrier.sortant.expedier');

  const handleOpenModal = (courierToEdit?: Courier) => {
    setFormError(null);
    if (courierToEdit) {
      setEditingCourier(courierToEdit);
      setRecipient(courierToEdit.recipientExternal || '');
      setSubject(courierToEdit.subject);
      setLinkedCourierId(courierToEdit.linkedCourierId || '');
    } else {
      setEditingCourier(null);
      setRecipient('');
      setSubject('');
      setLinkedCourierId('');
    }
    setShowCreateModal(true);
  };

  const handleSaveOutgoing = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (recipient.trim().length < 3) {
      setFormError('Le destinataire externe doit comporter au moins 3 caractères.');
      return;
    }
    if (subject.trim().length < 5) {
      setFormError("L'objet de la réponse doit comporter au moins 5 caractères.");
      return;
    }

    setSubmitting(true);
    try {
      if (editingCourier) {
        await updateOutgoingCourier(editingCourier.id, {
          recipientExternal: recipient.trim(),
          subject: subject.trim(),
          linkedCourierId: linkedCourierId || null,
        });
      } else {
        await registerOutgoingCourier({
          recipientExternal: recipient.trim(),
          subject: subject.trim(),
          linkedCourierId: linkedCourierId || undefined,
          fileName: 'Courrier_Sortant.pdf',
        });
      }
      refresh();
      setShowCreateModal(false);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Échec');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDispatch = async () => {
    if (!dispatchId) return;
    try {
      await dispatchOutgoingCourier(dispatchId);
      refresh();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Échec expédition');
    } finally {
      setDispatchId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10 animate-fade-in font-sans">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs">
        <div>
          <div className="flex items-center space-x-2 text-[rgb(79,70,229)] text-xs font-semibold">
            <Send className="w-4 h-4 text-[rgb(79,70,229)]" />
            <span>Registre Officiel de la DFM</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight mt-1">
            Gestion des Courriers & Réponses Sortants
          </h1>
          <p className="text-slate-500 text-xs mt-0.5 font-normal">
            Numérotation SORTANT, liaison entrant et expédition contrôlée.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => handleOpenModal()}
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white font-bold text-xs shadow-2xs transition-all shrink-0"
          >
            <FilePlus className="w-4 h-4" />
            <span>Créer un Courrier Sortant</span>
          </button>
        )}
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <table className="w-full text-left text-xs table-fixed">
          <thead className="bg-slate-50 text-slate-600 font-semibold text-[10px] uppercase tracking-wider border-b border-slate-100">
            <tr>
              <th className="p-3.5 pl-4 w-44">N° Sortant</th>
              <th className="p-3.5 w-48">Destinataire</th>
              <th className="p-3.5">Objet</th>
              <th className="p-3.5 w-44">Entrant lié</th>
              <th className="p-3.5 w-32">Statut</th>
              <th className="p-3.5 text-right pr-4 w-28">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {loading ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  Chargement…
                </td>
              </tr>
            ) : outgoingCouriers.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  Aucun courrier sortant enregistré pour le moment.
                </td>
              </tr>
            ) : (
              outgoingCouriers.map((c) => {
                const linked = incomingCouriers.find((i) => i.id === c.linkedCourierId);
                const editable = c.status !== 'TERMINE' && c.status !== 'ARCHIVE';
                return (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="p-3.5 pl-4 font-mono font-bold text-slate-900 truncate">
                      {c.internalNumber}
                    </td>
                    <td
                      className="p-3.5 text-slate-800 font-semibold truncate"
                      title={c.recipientExternal || ''}
                    >
                      {c.recipientExternal || '—'}
                    </td>
                    <td className="p-3.5 text-slate-700 font-normal truncate" title={c.subject}>
                      {c.subject}
                    </td>
                    <td className="p-3.5 truncate">
                      {linked ? (
                        <span className="inline-flex items-center space-x-1 font-mono text-[11px] text-[rgb(79,70,229)] bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                          <Link2 className="w-3 h-3" />
                          <span>{linked.internalNumber}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400">Autonome</span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <StatusBadge status={c.status} size="sm" />
                    </td>
                    <td className="p-3.5 text-right pr-4 space-x-1">
                      {editable && (
                        <button
                          type="button"
                          onClick={() => handleOpenModal(c)}
                          className="p-1.5 text-slate-400 hover:text-[rgb(79,70,229)] transition-colors rounded-lg hover:bg-slate-100 inline-flex"
                          title="Modifier"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      )}
                      {editable && canDispatch && (
                        <button
                          type="button"
                          onClick={() => setDispatchId(c.id)}
                          className="p-1.5 text-emerald-600 hover:bg-emerald-50 transition-colors rounded-lg inline-flex"
                          title="Expédier"
                        >
                          <Truck className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <form
            onSubmit={handleSaveOutgoing}
            className="bg-white rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl text-xs border border-slate-200"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <Send className="w-4 h-4 text-[rgb(79,70,229)]" />
                <span>
                  {editingCourier ? 'Modifier le Courrier Sortant' : 'Nouveau Courrier Sortant'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-1">
              <label className="font-bold text-slate-800">Lier à un courrier entrant (optionnel)</label>
              <select
                value={linkedCourierId}
                onChange={(e) => setLinkedCourierId(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="">— Aucun (autonome) —</option>
                {incomingCouriers.map((inc) => (
                  <option key={inc.id} value={inc.id}>
                    {inc.internalNumber} — {inc.sender} ({inc.subject.substring(0, 30)}…)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-800">Destinataire externe *</label>
              <input
                type="text"
                required
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="Ex: Recteur USJPB"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-800">Objet *</label>
              <textarea
                required
                rows={3}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Objet exact de la lettre sortante…"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)]"
              />
            </div>

            <div className="flex items-center justify-end space-x-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 font-semibold hover:bg-slate-50"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 bg-[rgb(79,70,229)] hover:bg-[#4338CA] disabled:opacity-60 text-white rounded-xl font-bold shadow-2xs transition-all flex items-center space-x-1.5"
              >
                <Save className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Enregistrement…'
                    : editingCourier
                      ? 'Mettre à jour'
                      : 'Numéroter & Enregistrer'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(dispatchId)}
        title="Expédier le courrier"
        message="Confirmez l'expédition officielle de ce courrier sortant. Le dossier passera au statut Terminé."
        confirmText="Expédier"
        cancelText="Annuler"
        type="info"
        onConfirm={() => void handleConfirmDispatch()}
        onCancel={() => setDispatchId(null)}
      />
    </div>
  );
}
