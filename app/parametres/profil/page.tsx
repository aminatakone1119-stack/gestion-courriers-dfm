'use client';

import React, { useEffect, useState } from 'react';
import { DfmStore } from '@/lib/mock-store';
import { UserProfile } from '@/lib/types';
import {
  UserCheck2,
  ShieldCheck,
  CheckCircle2,
  FileSignature,
  Eye,
  Building2,
  Phone,
  Mail
} from 'lucide-react';

export default function ProfilPage() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [hasActiveSig, setHasActiveSig] = useState<boolean>(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      const user = DfmStore.getCurrentUser();
      setCurrentUser(user);
      setHasActiveSig(Boolean(user.hasActiveSignature));
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const activeUser = currentUser || DfmStore.getInitialUser();

  const handleToggleSignature = () => {
    const newState = !hasActiveSig;
    setHasActiveSig(newState);
    
    // Create updated user object cleanly without mutating state directly
    const updatedUser: UserProfile = {
      ...activeUser,
      hasActiveSignature: newState
    };
    setCurrentUser(updatedUser);

    DfmStore.addAuditEntry(
      activeUser.id,
      activeUser.fullName,
      activeUser.roleCode,
      newState ? 'SIGNATURE_ACTIVATED' : 'SIGNATURE_DEACTIVATED',
      'UserProfile',
      activeUser.id,
      `Changement d'état de la signature personnelle : ${newState ? 'Actif' : 'Inactif'}`
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-2 text-slate-500 text-xs font-medium">
            <UserCheck2 className="w-4 h-4 text-[#6971B0]" />
            <span>Gestion de Profil & Identité Numerique</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight mt-1">
            Profil Utilisateur & Signature Intérieure
          </h1>
        </div>
        <span className="text-xs font-mono font-bold bg-indigo-50 text-indigo-700 px-3 py-1 rounded-xl">
          {activeUser.roleCode}
        </span>
      </div>

      {/* Main Profile Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4 text-xs">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
            Informations Administratives
          </h2>

          <div className="space-y-3">
            <div>
              <span className="text-slate-400 font-medium block">Nom complet:</span>
              <p className="font-bold text-slate-800 text-sm">{activeUser.fullName}</p>
            </div>

            <div className="flex items-center space-x-2">
              <Mail className="w-4 h-4 text-slate-400" />
              <span className="font-medium text-slate-700">{activeUser.email}</span>
            </div>

            <div className="flex items-center space-x-2">
              <Phone className="w-4 h-4 text-slate-400" />
              <span className="font-medium text-slate-700">{activeUser.phone || '+223 20 22 45 00'}</span>
            </div>

            <div className="flex items-center space-x-2">
              <Building2 className="w-4 h-4 text-slate-400" />
              <span className="font-medium text-slate-700">Rattaché à : <strong className="text-slate-900">{activeUser.unitId}</strong></span>
            </div>
          </div>
        </div>

        {/* Signature Manager */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-1.5">
              <FileSignature className="w-4 h-4 text-pink-600" />
              <span>Griffe de Signature Intérieure</span>
            </h2>
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${hasActiveSig ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
              {hasActiveSig ? 'Active' : 'Inactive'}
            </span>
          </div>

          <p className="text-slate-500">
            La signature est privée et conservée dans un espace sécurisé. Elle est uniquement appliquée à la demande explicite lors de la validation d&apos;une Fiche de Traitement.
          </p>

          {/* Signature SVG Seal Box */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col items-center justify-center space-y-2">
            <div className="w-48 h-16 bg-white border border-slate-300 rounded-lg shadow-2xs flex items-center justify-center p-2">
              {activeUser.signatureUrl ? (
                <div dangerouslySetInnerHTML={{ __html: activeUser.signatureUrl }} />
              ) : (
                <span className="font-serif italic font-bold text-slate-700">{activeUser.fullName}</span>
              )}
            </div>
            <span className="text-[10px] text-slate-400">Empreinte SHA256 & Horodatage DFM-MTFPDS</span>
          </div>

          <div className="pt-2 flex items-center justify-between border-t border-slate-100">
            <span className="font-medium text-slate-700">Activer l&apos;usage de la signature :</span>
            <button
              onClick={handleToggleSignature}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                hasActiveSig
                  ? 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200'
                  : 'bg-pink-600 hover:bg-pink-700 text-white shadow-md'
              }`}
            >
              {hasActiveSig ? 'Désactiver' : 'Activer la Signature'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
