'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { DfmStore } from '@/lib/mock-store';
import { Courier, UserProfile } from '@/lib/types';
import { CourierCard } from '@/components/ui/CourierCard';
import {
  FileCheck,
  Search,
  ShieldAlert,
  CheckCircle2
} from 'lucide-react';

export default function AExaminerPage() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [couriersToReview, setCouriersToReview] = useState<Courier[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      const user = DfmStore.getCurrentUser();
      setCurrentUser(user);
      const all = DfmStore.getCouriers();
      setCouriersToReview(all.filter(c => c.status === 'A_EXAMINER'));
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const activeUser = currentUser || DfmStore.getInitialUser();
  const canReview = DfmStore.hasPermission(activeUser, 'courrier.examiner');

  if (currentUser && !canReview) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center space-y-3">
        <ShieldAlert className="w-12 h-12 text-red-500 mx-auto" />
        <h2 className="text-lg font-bold text-red-800">Accès Résevé à la Direction DFM</h2>
        <p className="text-xs text-red-600">
          Votre rôle actuel (<strong className="font-semibold">{activeUser.roleCode}</strong>) n&apos;a pas la permission de consulter la boîte d&apos;examen de la Direction.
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
            Boîte d&apos;Examen des Courriers ({couriersToReview.length})
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Espace d&apos;imputation, consignes de la Fiche de Traitement et signature des décisions.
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
          <h3 className="text-sm font-bold text-slate-800">Aucun courrier en attente d&apos;examen</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Tous les courriers transmis par le Secrétariat ont été examinés ou aucun dossier n&apos;est actuellement en file d&apos;attente.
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
            <CourierCard
              key={c.id}
              courier={c}
              actionUrl={`/a-examiner/${c.id}`}
              actionLabel="Examiner le Dossier"
            />
          ))}
        </div>
      )}
    </div>
  );
}
