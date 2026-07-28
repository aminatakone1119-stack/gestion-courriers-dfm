'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { DfmStore } from '@/lib/mock-store';
import { Courier, CourierStatus, UserProfile } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PriorityBadge } from '@/components/ui/PriorityBadge';
import { FicheInstructionTag } from '@/components/ui/FicheInstructionTag';
import {
  Inbox,
  FilePlus,
  Search,
  Filter,
  FileText,
  Calendar,
  Send,
  Eye,
  CheckCircle2,
  XCircle,
  Clock
} from 'lucide-react';

export default function CourriersEntrantsPage() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedCourier, setSelectedCourier] = useState<Courier | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentUser(DfmStore.getCurrentUser());
      setCouriers(DfmStore.getCouriers().filter(c => c.direction === 'ENTRANT'));
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const activeUser = currentUser || DfmStore.getInitialUser();

  const handleSubmitToDirectrice = (id: string) => {
    try {
      const updated = DfmStore.submitToDirectrice(id);
      setCouriers(DfmStore.getCouriers().filter(c => c.direction === 'ENTRANT'));
      if (selectedCourier?.id === id) setSelectedCourier(updated);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const filteredCouriers = couriers.filter(c => {
    const matchesSearch =
      c.internalNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.externalReference && c.externalReference.toLowerCase().includes(searchTerm.toLowerCase())) ||
      c.sender.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.subject.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = selectedStatus === 'ALL' || c.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
        <div>
          <div className="flex items-center space-x-2 text-slate-500 text-xs font-medium">
            <Inbox className="w-4 h-4 text-[#6971B0]" />
            <span>Service du Secrétariat & Registre</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight mt-1">
            Registre des Courriers Entrants
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Numérotation atomique, enregistrement avec références distinctes et suivi du circuit.
          </p>
        </div>

        {DfmStore.hasPermission(activeUser, 'courrier.entrant.creer') && (
          <Link
            href="/courriers-entrants/nouveau"
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-[#6971B0] hover:bg-indigo-700 text-white font-semibold text-xs shadow-md transition-all shrink-0"
          >
            <FilePlus className="w-4 h-4" />
            <span>Enregistrer un courrier</span>
          </Link>
        )}
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher (N°, Réf, expéditeur, objet)..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#6971B0]"
          />
        </div>

        <div className="flex items-center space-x-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="text-xs text-slate-500 font-medium shrink-0">Statut:</span>
          {['ALL', 'ENREGISTRE', 'A_EXAMINER', 'IMPUTE', 'EN_TRAITEMENT', 'TERMINE', 'REJETE'].map((st) => (
            <button
              key={st}
              onClick={() => setSelectedStatus(st)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedStatus === st
                  ? 'bg-[#2F3A4C] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'ALL' ? 'Tous' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Table & Detail Split Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Table Column */}
        <div className={selectedCourier ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="p-3.5 pl-4">N° Interne DFM</th>
                    <th className="p-3.5">Réf. Expéditeur</th>
                    <th className="p-3.5">Expéditeur</th>
                    <th className="p-3.5">Objet</th>
                    <th className="p-3.5">Statut</th>
                    <th className="p-3.5">Priorité</th>
                    <th className="p-3.5 text-right pr-4">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredCouriers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400 text-xs">
                        Aucun courrier ne correspond à vos critères.
                      </td>
                    </tr>
                  ) : (
                    filteredCouriers.map((c) => (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedCourier(c)}
                        className={`hover:bg-slate-50 cursor-pointer transition-colors ${
                          selectedCourier?.id === c.id ? 'bg-indigo-50/60 font-semibold' : ''
                        }`}
                      >
                        <td className="p-3.5 pl-4 font-mono text-slate-900">{c.internalNumber}</td>
                        <td className="p-3.5 text-slate-500">{c.externalReference || '—'}</td>
                        <td className="p-3.5 text-slate-800 max-w-xs truncate">{c.sender}</td>
                        <td className="p-3.5 text-slate-700 max-w-xs truncate font-normal">{c.subject}</td>
                        <td className="p-3.5">
                          <StatusBadge status={c.status} size="sm" />
                        </td>
                        <td className="p-3.5">
                          <PriorityBadge priority={c.priority} />
                        </td>
                        <td className="p-3.5 text-right pr-4 space-x-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedCourier(c);
                            }}
                            className="p-1 rounded hover:bg-slate-200 text-slate-600"
                            title="Aperçu du dossier"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Selected Detail Drawer */}
        {selectedCourier && (
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-md space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[10px] font-mono font-bold text-pink-600 bg-pink-50 px-2 py-0.5 rounded">
                    Dossier Référence
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 font-mono mt-1">
                    {selectedCourier.internalNumber}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedCourier(null)}
                  className="text-slate-400 hover:text-slate-600 text-xs font-bold p-1"
                >
                  ✕
                </button>
              </div>

              {/* Status and Step */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">Statut actuel:</span>
                  <StatusBadge status={selectedCourier.status} size="sm" />
                </div>
                <div className="text-[11px] text-slate-600 font-medium flex items-center space-x-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{selectedCourier.currentStep}</span>
                </div>
              </div>

              {/* Courier Attributes */}
              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-slate-400 font-medium">Réf. Expéditeur:</span>
                  <p className="font-semibold text-slate-800">{selectedCourier.externalReference || 'Aucune'}</p>
                </div>

                <div>
                  <span className="text-slate-400 font-medium">Expéditeur:</span>
                  <p className="font-semibold text-slate-800">{selectedCourier.sender}</p>
                </div>

                <div>
                  <span className="text-slate-400 font-medium">Objet:</span>
                  <p className="font-normal text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-100 mt-1">
                    {selectedCourier.subject}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                  <div>
                    <span className="text-slate-400">Date réception:</span>
                    <p className="font-medium text-slate-800">{selectedCourier.receptionDate}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Type courrier:</span>
                    <p className="font-medium text-slate-800">{selectedCourier.courierType}</p>
                  </div>
                </div>
              </div>

              {/* Decision / Instructions if exists */}
              {selectedCourier.decisions.length > 0 && (
                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <span className="text-xs font-bold text-slate-800">Décision & Imputation Direction</span>
                  {selectedCourier.decisions.map((d) => (
                    <div key={d.id} className="bg-purple-50/70 p-3 rounded-xl border border-purple-100 space-y-2 text-xs">
                      <div className="flex items-center justify-between text-[11px] text-purple-900 font-semibold">
                        <span>{d.decisionType}</span>
                        <span>{d.createdAt.split('T')[0]}</span>
                      </div>

                      {d.observationDfm && (
                        <p className="text-[11px] text-purple-800 italic bg-white p-2 rounded border border-purple-100">
                          &quot;{d.observationDfm}&quot;
                        </p>
                      )}

                      <div className="flex flex-wrap pt-1">
                        {d.instructions.map((inst) => (
                          <FicheInstructionTag key={inst} code={inst} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Documents List */}
              <div className="border-t border-slate-100 pt-3">
                <span className="text-xs font-bold text-slate-800 block mb-2">Documents Rattachés</span>
                {selectedCourier.documents.map((doc) => (
                  <a
                    key={doc.id}
                    href={doc.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between p-2.5 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 text-xs text-slate-700 transition-colors"
                  >
                    <div className="flex items-center space-x-2 truncate">
                      <FileText className="w-4 h-4 text-pink-500 shrink-0" />
                      <span className="truncate font-medium">{doc.title}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono shrink-0 ml-2">v{doc.version}</span>
                  </a>
                ))}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="border-t border-slate-100 pt-4 space-y-2">
              {selectedCourier.status === 'ENREGISTRE' && DfmStore.hasPermission(activeUser, 'courrier.entrant.transmettre_examen') && (
                <button
                  onClick={() => handleSubmitToDirectrice(selectedCourier.id)}
                  className="w-full py-2.5 bg-purple-700 hover:bg-purple-800 text-white rounded-xl font-semibold text-xs shadow-md transition-colors flex items-center justify-center space-x-2"
                >
                  <Send className="w-4 h-4" />
                  <span>Transmettre à la Directrice</span>
                </button>
              )}

              {selectedCourier.status === 'A_EXAMINER' && DfmStore.hasPermission(activeUser, 'courrier.examiner') && (
                <Link
                  href={`/a-examiner/${selectedCourier.id}`}
                  className="w-full py-2.5 bg-[#6971B0] hover:bg-indigo-700 text-white rounded-xl font-semibold text-xs shadow-md transition-colors flex items-center justify-center space-x-2"
                >
                  <Eye className="w-4 h-4" />
                  <span>Ouvrir l&apos;écran d&apos;examen DFM</span>
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
