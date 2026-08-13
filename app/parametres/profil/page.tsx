'use client';

import React, { useEffect, useState } from 'react';
import {
  getMySignatureUrl,
  listOrganizationalUnits,
  updateMyProfile,
  uploadMySignature,
} from '@/lib/org-client';
import { useAuth, useCurrentUser } from '@/contexts/AuthContext';
import { OrganizationalUnit } from '@/lib/types';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { isAllowedSignatureType } from '@/lib/upload-constraints';
import {
  UserCheck2,
  FileSignature,
  Building2,
  Phone,
  Mail,
  Upload,
  Save,
  CheckCircle2,
  User,
  ShieldCheck,
  Award,
  X,
} from 'lucide-react';

export default function ProfilPage() {
  const activeUser = useCurrentUser();
  const { refreshProfile } = useAuth();
  const [units, setUnits] = useState<OrganizationalUnit[]>([]);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [title, setTitle] = useState('');
  const [unitId, setUnitId] = useState('');
  const [hasActiveSig, setHasActiveSig] = useState(false);
  const [signatureUrl, setSignatureUrl] = useState('');
  const [signatureFile, setSignatureFile] = useState<File | null>(null);

  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setFullName(activeUser.fullName || '');
      setEmail(activeUser.email || '');
      setPhone(activeUser.phone || '');
      setTitle(activeUser.title || 'Cadre Administratif DFM');
      setUnitId(activeUser.unitId || 'DFM');
      setHasActiveSig(Boolean(activeUser.hasActiveSignature));
      setSignatureUrl(activeUser.signatureUrl || '');

      void listOrganizationalUnits()
        .then(setUnits)
        .catch(() => setUnits([]));

      if (isSupabaseDataMode()) {
        void getMySignatureUrl()
          .then((url) => {
            if (url) setSignatureUrl(url);
          })
          .catch(() => undefined);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [activeUser]);

  const handleSignatureFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isAllowedSignatureType(file.type, file.name)) {
      alert('Formats acceptés : PNG, JPG, WEBP, SVG.');
      e.target.value = '';
      return;
    }
    setSignatureFile(file);
    const preview = URL.createObjectURL(file);
    setSignatureUrl(preview);
    setHasActiveSig(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      if (signatureFile) {
        const url = await uploadMySignature(signatureFile);
        setSignatureUrl(url);
        setSignatureFile(null);
      }

      await updateMyProfile({
        fullName: fullName.trim(),
        phone: phone.trim(),
        unitId,
        hasActiveSignature: hasActiveSig,
      });

      await refreshProfile();
      setSuccessMessage(
        'Vos informations de profil et vos préférences de signature ont été enregistrées avec succès !'
      );
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Échec de l’enregistrement');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 animate-fade-in font-sans">
      <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[rgb(79,70,229)] text-xs font-semibold">
            <UserCheck2 className="w-4 h-4 text-[rgb(79,70,229)]" />
            <span>Espace Identité & Sécurité Personnelle</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight mt-1">
            Gestion de Profil & Signature Intérieure
          </h1>
          <p className="text-slate-500 text-xs mt-0.5 font-normal">
            Mettez à jour vos coordonnées administratives et votre griffe de validation.
          </p>
        </div>

        <div className="inline-flex items-center space-x-2 px-3 py-1.5 bg-indigo-50 border border-indigo-100 rounded-xl text-xs font-bold text-[rgb(79,70,229)] shrink-0">
          <ShieldCheck className="w-4 h-4" />
          <span>Compte Vérifié DFM</span>
        </div>
      </div>

      {successMessage && (
        <div className="p-4 bg-emerald-50 text-emerald-800 text-xs rounded-2xl border border-emerald-200 flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="p-4 bg-red-50 text-red-700 text-xs rounded-2xl border border-red-200">
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSaveProfile} className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs space-y-5 text-center">
          <div className="w-24 h-24 rounded-3xl bg-indigo-50 border-2 border-indigo-100 text-[rgb(79,70,229)] flex items-center justify-center font-extrabold text-2xl shadow-2xs overflow-hidden mx-auto">
            {fullName.charAt(0) || 'U'}
          </div>

          <div className="space-y-1">
            <h2 className="text-sm font-extrabold text-slate-900">{fullName || activeUser.fullName}</h2>
            <p className="text-xs text-[rgb(79,70,229)] font-semibold">{title || 'Cadre Administratif'}</p>
            <p className="text-[11px] text-slate-400 font-mono">{email || activeUser.email}</p>
          </div>

          <div className="pt-3 border-t border-slate-100 text-left text-xs space-y-2">
            <div className="flex items-center justify-between text-slate-600">
              <span className="text-slate-400 font-medium">Unité:</span>
              <span className="font-bold text-slate-900">
                {units.find((u) => u.id === unitId)?.code || unitId}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span className="text-slate-400 font-medium">Signature:</span>
              <span
                className={`font-bold px-2 py-0.5 rounded-md text-[10px] ${
                  hasActiveSig
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {hasActiveSig ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <User className="w-4 h-4 text-[rgb(79,70,229)]" /> Identité administrative
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Nom complet</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5" /> Email
                </label>
                <input
                  value={email}
                  disabled
                  className="w-full p-2.5 bg-slate-100 border border-slate-200 rounded-xl text-slate-500"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" /> Téléphone
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Titre / Fonction (affichage)</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="font-bold text-slate-700 flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5" /> Unité de rattachement
                </label>
                <select
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <FileSignature className="w-4 h-4 text-[rgb(79,70,229)]" /> Signature intérieure
            </h3>

            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-5 bg-slate-50 text-center relative">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleSignatureFileChange}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              {signatureUrl ? (
                <div className="h-24 flex items-center justify-center bg-white rounded-xl border border-slate-200 mb-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={signatureUrl} alt="Signature" className="max-h-20 object-contain" />
                </div>
              ) : (
                <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              )}
              <p className="text-xs font-semibold text-slate-700">
                Glissez ou cliquez pour charger votre griffe (PNG, JPG, WEBP, SVG)
              </p>
              {signatureUrl && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSignatureUrl('');
                    setSignatureFile(null);
                    setHasActiveSig(false);
                  }}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] text-red-600 font-semibold"
                >
                  <X className="w-3.5 h-3.5" /> Retirer
                </button>
              )}
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={hasActiveSig}
                onChange={(e) => setHasActiveSig(e.target.checked)}
                className="rounded border-slate-300 text-[rgb(79,70,229)]"
              />
              <Award className="w-4 h-4 text-[rgb(79,70,229)]" />
              Activer l&apos;usage de la signature électronique
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[rgb(79,70,229)] hover:bg-[#4338CA] disabled:opacity-60 text-white text-xs font-bold"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Enregistrement…' : 'Enregistrer le profil'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
