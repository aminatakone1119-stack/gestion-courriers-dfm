'use client';

import React, { useEffect, useState } from 'react';
import { DfmStore } from '@/lib/mock-store';
import { Courier, UserProfile } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  Send,
  FilePlus,
  Link2,
  FileText,
  Search,
  CheckCircle2,
  ArrowRight,
  X,
  AlertCircle,
  Edit2,
  Save
} from 'lucide-react';

export default function CourriersSortantsPage() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [outgoingCouriers, setOutgoingCouriers] = useState<Courier[]>([]);
  const [incomingCouriers, setIncomingCouriers] = useState<Courier[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCourier, setEditingCourier] = useState<Courier | null>(null);

  // Form state
  const [recipient, setRecipient] = useState('');
  const [subject, setSubject] = useState('');
  const [linkedCourierId, setLinkedCourierId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentUser(DfmStore.getCurrentUser());
      const all = DfmStore.getCouriers();
      setOutgoingCouriers(all.filter(c => c.direction === 'SORTANT'));
      setIncomingCouriers(all.filter(c => c.direction === 'ENTRANT'));
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const activeUser = currentUser || DfmStore.getInitialUser();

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

  const handleSaveOutgoing = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Regex Validation: Recipient
    if (recipient.trim().length < 3) {
      setFormError('Le destinataire externe doit comporter au moins 3 caractères.');
      return;
    }

    // Regex Validation: Subject
    if (subject.trim().length < 5) {
      setFormError('L\'objet de la réponse doit comporter au moins 5 caractères.');
      return;
    }

    const now = new Date().toISOString();

    if (editingCourier) {
      const updated: Courier = {
        ...editingCourier,
        recipientExternal: recipient.trim(),
        subject: subject.trim(),
        linkedCourierId: linkedCourierId || undefined,
        updatedAt: now,
      };
      DfmStore.saveCourier(updated);
      DfmStore.addAuditEntry(
        activeUser.id,
        activeUser.fullName,
        activeUser.roleCode,
        'OUTGOING_COURIER_UPDATED',
        'Courier',
        updated.id,
        `Modification du courrier sortant N° ${updated.internalNumber}`
      );
    } else {
      const numCount = outgoingCouriers.length + 88;
      const internalNumber = `2026/${String(numCount).padStart(6, '0')}/DFM-SORTANT`;

      const newOutgoing: Courier = {
        id: `sortant-${Date.now()}`,
        direction: 'SORTANT',
        internalNumber,
        receptionDate: now.split('T')[0],
        documentDate: now.split('T')[0],
        sender: 'Direction des Finances et du Matériel (DFM-MTFPDS)',
        recipientExternal: recipient.trim(),
        subject: subject.trim(),
        courierType: 'Note / Réponse Sortante',
        priority: 'NORMALE',
        confidentiality: 'PUBLIC',
        status: 'TERMINE',
        registeredBy: activeUser.id,
        originUnitId: activeUser.unitId,
        currentStep: 'Expédié aux destinataires',
        linkedCourierId: linkedCourierId || undefined,
        documents: [
          {
            id: `doc-sortant-${Date.now()}`,
            courierId: `sortant-${Date.now()}`,
            title: `Reponse_Sortante_${internalNumber.replace(/\//g, '_')}.pdf`,
            category: 'REPONSE',
            fileName: 'Courrier_Sortant_Signe.pdf',
            fileSize: 640000,
            mimeType: 'application/pdf',
            fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
            version: 1,
            uploadedAt: now,
          },
        ],
        decisions: [],
        assignments: [],
        createdAt: now,
        updatedAt: now,
      };

      DfmStore.saveCourier(newOutgoing);
      DfmStore.addAuditEntry(
        activeUser.id,
        activeUser.fullName,
        activeUser.roleCode,
        'OUTGOING_COURIER_REGISTERED',
        'Courier',
        newOutgoing.id,
        `Enregistrement du courrier sortant N° ${internalNumber} pour ${recipient.trim()}`
      );
    }

    const all = DfmStore.getCouriers();
    setOutgoingCouriers(all.filter(c => c.direction === 'SORTANT'));
    setShowCreateModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
        <div>
          <div className="flex items-center space-x-2 text-[#EC4887] text-xs font-semibold">
            <Send className="w-4 h-4 text-[#6971B0]" />
            <span>Registre Officiel de la DFM</span>
          </div>
          <h1 className="text-xl font-bold text-[#2F3A4C] tracking-tight mt-1">
            Gestion des Courriers & Réponses Sortants
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Émission, numérotation séquentielle et liaison avec les courriers entrants.
          </p>
        </div>

        <button
          onClick={() => handleOpenModal()}
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-[#EC4887] hover:bg-pink-600 text-white font-semibold text-xs shadow-md transition-all shrink-0"
        >
          <FilePlus className="w-4 h-4" />
          <span>Créer un Courrier Sortant</span>
        </button>
      </div>

      {/* Outgoing List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-100">
              <tr>
                <th className="p-3.5 pl-4">N° Sortant</th>
                <th className="p-3.5">Destinataire Externe</th>
                <th className="p-3.5">Objet du courrier</th>
                <th className="p-3.5">Courrier Entrant Lié</th>
                <th className="p-3.5">Statut Expédition</th>
                <th className="p-3.5 text-right pr-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {outgoingCouriers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    Aucun courrier sortant enregistré pour le moment.
                  </td>
                </tr>
              ) : (
                outgoingCouriers.map((c) => {
                  const linked = incomingCouriers.find(i => i.id === c.linkedCourierId);
                  return (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="p-3.5 pl-4 font-mono font-bold text-[#2F3A4C]">{c.internalNumber}</td>
                      <td className="p-3.5 text-[#2F3A4C] font-semibold">{c.recipientExternal || 'Destinataire Général'}</td>
                      <td className="p-3.5 text-slate-700 font-normal max-w-xs truncate">{c.subject}</td>
                      <td className="p-3.5">
                        {linked ? (
                          <span className="inline-flex items-center space-x-1 font-mono text-[11px] text-[#6971B0] bg-[#F6E6EF]/60 px-2 py-0.5 rounded border border-[#6971B0]/20">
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
                      <td className="p-3.5 text-right pr-4">
                        <button
                          onClick={() => handleOpenModal(c)}
                          className="p-1.5 text-slate-400 hover:text-[#6971B0] transition-colors"
                          title="Modifier"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <form onSubmit={handleSaveOutgoing} className="bg-white rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl text-xs border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#2F3A4C] flex items-center space-x-2">
                <Send className="w-5 h-5 text-[#EC4887]" />
                <span>{editingCourier ? 'Modifier le Courrier Sortant' : 'Nouveau Courrier / Note Sortante'}</span>
              </h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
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
              <label className="font-bold text-[#2F3A4C]">Lier à un courrier entrant existant (Optionnel)</label>
              <select
                value={linkedCourierId}
                onChange={(e) => setLinkedCourierId(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              >
                <option value="">-- Aucun (Courrier sortant autonome) --</option>
                {incomingCouriers.map((inc) => (
                  <option key={inc.id} value={inc.id}>
                    {inc.internalNumber} - {inc.sender} ({inc.subject.substring(0, 30)}...)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#2F3A4C]">Destinataire Externe *</label>
              <input
                type="text"
                required
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="Ex: Recteur de l'Université des Sciences Juridiques et Politiques de Bamako"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#6971B0]"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#2F3A4C]">Objet de la réponse ou note *</label>
              <textarea
                required
                rows={3}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Précisez l'objet exact de la lettre sortante..."
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#6971B0]"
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
                className="px-5 py-2 bg-[#EC4887] hover:bg-pink-600 text-white rounded-xl font-bold shadow-md transition-all flex items-center space-x-1.5"
              >
                <Save className="w-4 h-4" />
                <span>{editingCourier ? 'Mettre à jour' : 'Numéroter & Expédier'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
