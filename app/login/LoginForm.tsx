'use client';

import React, { useActionState, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signInWithPassword, type AuthActionState } from '@/app/actions/auth';
import { useAuth } from '@/contexts/AuthContext';
import { DfmStore, type OrgConfig } from '@/lib/mock-store';
import { Mail, Lock, AlertCircle, Building2, ArrowRight, Eye, EyeOff } from 'lucide-react';

const initialState: AuthActionState = {};

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshProfile } = useAuth();
  const nextPath = searchParams.get('next') || '/';
  const [state, formAction, pending] = useActionState(signInWithPassword, initialState);
  const [orgConfig] = useState<OrgConfig>(() => DfmStore.getOrgConfig());
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!state.success) return;

    let cancelled = false;
    void refreshProfile().then(() => {
      if (cancelled) return;
      router.replace(state.next || '/');
      router.refresh();
    });

    return () => {
      cancelled = true;
    };
  }, [refreshProfile, router, state.next, state.success]);

  const orgName = orgConfig?.name || 'DFM Courrier';

  return (
    <div
      className="login-light-surface relative min-h-screen flex items-center justify-center overflow-hidden bg-cover bg-center p-4 font-sans sm:p-6"
      style={{ backgroundImage: "url('/login-background.jpg')" }}
    >
      <div className="absolute inset-0 bg-slate-950/55" aria-hidden="true" />
      <div className="relative w-full max-w-md space-y-7 animate-fade-in">
        <div className="text-center">
          {orgConfig?.logoUrl ? (
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center overflow-hidden rounded-3xl border border-white/80 bg-white p-2 shadow-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={orgConfig.logoUrl}
                alt=""
                className="h-full w-full object-contain"
              />
            </div>
          ) : (
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl border border-white/60 bg-white/95 text-brand-600 shadow-xl">
              <Building2 className="w-9 h-9 text-brand-600" />
            </div>
          )}

        
          <h1 className="text-xl font-extrabold tracking-tight text-white">{orgName}</h1>
          <p className="mx-auto mt-2 max-w-xs text-xs font-medium leading-relaxed text-slate-100 drop-shadow-md">
            Connectez-vous pour accéder au système de gestion du courrier.
          </p>
        </div>

        <div className="space-y-5 rounded-[2rem] border border-white/70 bg-white/95 p-6 shadow-2xl backdrop-blur-md sm:p-8">
          {state?.error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 bg-red-50 text-red-700 text-xs rounded-2xl border border-red-100"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed font-medium">{state.error}</span>
            </div>
          )}

          <form action={formAction} method="post" className="space-y-5">
            <input type="hidden" name="next" value={nextPath} />

            <div className="space-y-2">
              <label htmlFor="email" className="block text-xs font-bold text-slate-700">
                Adresse email
              </label>
              <div className="group relative">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-brand-600" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  placeholder="nom.prenom@mtfpds.gov.ml"
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50/80 pl-10 pr-4 text-xs font-medium text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-brand-600 focus:bg-white focus:ring-4 focus:ring-brand-600/10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="block text-xs font-bold text-slate-700">
                Mot de passe
              </label>
              <div className="group relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-brand-600" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50/80 pl-10 pr-11 text-xs font-medium text-slate-900 outline-none transition-all focus:border-brand-600 focus:bg-white focus:ring-4 focus:ring-brand-600/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={pending}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand-600 to-indigo-600 text-xs font-bold text-white shadow-lg shadow-brand-600/25 transition-all hover:-translate-y-0.5 hover:from-brand-700 hover:to-indigo-700 hover:shadow-xl disabled:translate-y-0 disabled:opacity-60"
            >
              <span>{pending ? 'Connexion en cours…' : 'Se connecter'}</span>
              {!pending && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
          <p className="text-center text-[10px] font-medium text-slate-400">Accès réservé aux agents autorisés du MTFPDS.</p>
        </div>
      </div>
    </div>
  );
}
