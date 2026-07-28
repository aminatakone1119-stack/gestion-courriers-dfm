'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { DfmStore } from '@/lib/mock-store';
import { Courier, UserProfile } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PriorityBadge } from '@/components/ui/PriorityBadge';
import {
  FileCheck,
  Search,
  ArrowRight,
  ShieldAlert,
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export default function AExaminerPage() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [couriersToReview, setCouriersToReview] = useState<Courier[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const user = DfmStore.getCurrentUser();
    setCurrentUser(user);
    const all = DfmStore.getCouriers();
    setCouriersToReview(all.filter(c => c.status === 'A_EXAMINER'));
  }, []);

  if (!currentUser) return null;

  const canReview = DfmStore.hasPermission(currentUser, 'courrier.examiner');

  if (!canReview) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center space-y-3">
        <ShieldAlert className="w-12 h-12 text-red-500 mx-auto" />
        <h2 className="text-lg font-bold text-red-800">Accès Résevé à la Direction DFM</h2>
        <p className="text-xs text-red-600">
          Votre rôle actuel (<strong className="font-semibold">{currentUser.roleCode}</strong>) n'a pas la permission de consulter la boîte d'examen de la Direction.
        </p>
        <p className="text-xs text-slate-500">
          Veuillez utiliser le sélecteur de rôle en haut à droite pour basculer vers <strong className="text-slate-800">Mme la Directrice</strong> ou <strong className="text-slate-800">M. le DFM/Adjoint</strong> pour tester ce parcours.
        </p>
      </div>
    );
  }

  const filtered = couriersToReview.filter(c =>
    c.internalNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.sender.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.subject.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
        <div>
          <div className="flex items-center space-x-2 text-slate-500 text-xs font-medium">
            <FileCheck className="w-4 h-4 text-purple-600" />
            <span>Direction Général & Examen DFM</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight mt-1">
            Boîte d'Examen des Courriers ({couriersToReview.length})
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Espace d'imputation, consignes de la Fiche de Traitement et signature des décisions.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filtrer par N° interne, expéditeur, objet..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-[#6971B0]"
          />
        </div>
      </div>

      {/* Review Queue Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200/80 text-center space-y-3 shadow-2xs">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">Aucun courrier en attente d'examen</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Tous les courriers transmis par le Secrétariat ont été examinés ou aucun dossier n'est actuellement en file d'attente.
          </p>
          <Link
            href="/courriers-entrants"
            className="inline-block px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
          >
            Voir le registre général des entrants
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((c) => (
            <div
              key={c.id}
              className="bg-white p-5 rounded-2xl border border-purple-200 hover:border-purple-400 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-purple-900 bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-100">
                    {c.internalNumber}
                  </span>
                  <PriorityBadge priority={c.priority} />
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Expéditeur:</span>
                  <p className="text-xs font-bold text-slate-800 line-clamp-1">{c.sender}</p>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Objet du courrier:</span>
                  <p className="text-xs text-slate-700 font-medium line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-100 mt-0.5">
                    {c.subject}
                  </p>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100 pt-2">
                  <span>Reçu le: {c.receptionDate}</span>
                  <span className="font-medium text-pink-600">{c.courierType}</span>
                </div>
              </div>

              <Link
                href={`/a-examiner/${c.id}`}
                className="w-full py-2.5 bg-[#6971B0] hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center space-x-2"
              >
                <span>Examiner le Dossier</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
