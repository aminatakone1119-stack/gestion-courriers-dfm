'use client';

import React, { useActionState, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { signInWithPassword, type AuthActionState } from '@/app/actions/auth';
import { DfmStore, type OrgConfig } from '@/lib/mock-store';
import { Mail, Lock, AlertCircle, Building2, ArrowRight } from 'lucide-react';

const initialState: AuthActionState = {};

export default function LoginForm() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/';
  const [state, formAction, pending] = useActionState(signInWithPassword, initialState);
  const [orgConfig, setOrgConfig] = useState<OrgConfig | null>(null);

  useEffect(() => {
    setOrgConfig(DfmStore.getOrgConfig());
  }, []);

  const orgName = orgConfig?.name || 'DFM Courrier';

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-sm space-y-8 animate-fade-in">
        <div className="text-center">
          {orgConfig?.logoUrl ? (
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-2xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={orgConfig.logoUrl}
                alt=""
                className="h-full w-full object-contain"
              />
            </div>
          ) : (
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl border border-brand-100 bg-brand-50 text-brand-600 shadow-2xs">
              <Building2 className="w-9 h-9 text-brand-600" />
            </div>
          )}

          <p className="mb-1 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
            République du Mali · MTFPDS
          </p>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">{orgName}</h1>
          <p className="text-slate-500 text-xs mt-1 font-normal">
            Connectez-vous pour accéder au système de gestion du courrier.
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-2xs space-y-5">
          {state?.error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 bg-red-50 text-red-700 text-xs rounded-2xl border border-red-100"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed font-medium">{state.error}</span>
            </div>
          )}

          <form action={formAction} className="space-y-4">
            <input type="hidden" name="next" value={nextPath} />

            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-bold text-slate-700">
                Adresse email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  placeholder="nom.prenom@mtfpds.gov.ml"
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 bg-slate-50/50 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:bg-white focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition-all font-medium"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-xs font-bold text-slate-700">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 bg-slate-50/50 text-xs text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition-all font-medium"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={pending}
              className="w-full h-11 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-2xs disabled:opacity-60 transition-all flex items-center justify-center gap-2"
            >
              <span>{pending ? 'Connexion en cours…' : 'Se connecter'}</span>
              {!pending && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
