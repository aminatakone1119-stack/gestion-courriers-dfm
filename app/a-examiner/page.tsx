'use client';

import React, { useCallback, useState } from 'react';
import { listCouriersToReview } from '@/lib/courier-client';
import { Courier } from '@/lib/types';
import { CourierCard } from '@/components/ui/CourierCard';
import { useCurrentUser } from '@/contexts/AuthContext';
import { useDfmDataRefresh } from '@/hooks/use-dfm-data-refresh';
import { roleLabel } from '@/lib/role-labels';
import { can } from '@/lib/authorization/can';
import { FileCheck, Search, ShieldAlert, CheckCircle2 } from 'lucide-react';

export default function AExaminerPage() {
  const activeUser = useCurrentUser();
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  const refresh = useCallback(() => {
    void listCouriersToReview()
      .then(setCouriers)
      .catch((err: unknown) => {
        console.error(err);
        setCouriers([]);
      });
  }, []);

  useDfmDataRefresh(refresh);

  const canReview = can(activeUser, 'courrier.examiner');

  if (!canReview) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center space-y-3">
        <ShieldAlert className="w-12 h-12 text-red-500 mx-auto" />
        <h2 className="text-lg font-bold text-red-800">Accès réservé</h2>
        <p className="text-xs text-red-600">
          Votre profil ({roleLabel(activeUser.roleCode)}) n’a pas l’autorisation d’examiner les
          courriers.
        </p>
      </div>
    );
  }

  const matchesSearch = (courier: Courier) =>
    courier.internalNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    courier.sender.toLowerCase().includes(searchTerm.toLowerCase()) ||
    courier.subject.toLowerCase().includes(searchTerm.toLowerCase());
  const pending = couriers.filter((courier) => courier.status === 'A_EXAMINER' && matchesSearch(courier));

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-brand-600" />
            À examiner
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {pending.length} courrier{pending.length !== 1 ? 's' : ''} en attente
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher…"
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
          />
        </div>
      </div>

      {pending.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
          <p className="text-sm font-semibold text-slate-800">Boîte vide</p>
          <p className="text-xs text-slate-500">Aucun courrier à examiner pour le moment.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pending.map((courier) => (
            <div key={courier.id}>
              <CourierCard courier={courier} />
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
