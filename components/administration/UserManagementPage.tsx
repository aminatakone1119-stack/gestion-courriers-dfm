'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { roleLabel } from '@/lib/role-labels';
import { ASSIGNABLE_ROLE_CODES, isSuperAdminRole } from '@/lib/assignable-roles';
import { can } from '@/lib/authorization/can';
import { useCurrentUser } from '@/contexts/AuthContext';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { listOrganizationalUnits } from '@/lib/org-client';
import {
  createUserAction,
  listUsersAction,
  resetUserPasswordAction,
  updateUserAction,
  getSuperAdminQuotaAction,
} from '@/app/actions/users';
import { DfmStore } from '@/lib/mock-store';
import type { OrganizationalUnit, UserProfile } from '@/lib/types';
import {
  ShieldAlert,
  UserPlus,
  X,
  Edit,
  AlertCircle,
  Save,
  CheckCircle,
  XCircle,
  Building2,
  Search,
  Sliders,
  KeyRound,
} from 'lucide-react';

export default function UserManagementPage({ openCreateOnLoad = false }: { openCreateOnLoad?: boolean }) {
  const createOpened = useRef(false);
  const authUser = useCurrentUser();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [units, setUnits] = useState<OrganizationalUnit[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [saQuota, setSaQuota] = useState<{ count: number; max: number } | null>(null);

  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [title, setTitle] = useState('');
  const [roleCode, setRoleCode] = useState('CHEF_UNITE');
  const [unitId, setUnitId] = useState('DIV_FINANCES');
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [userActive, setUserActive] = useState(true);
  const [userFormError, setUserFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [resetTarget, setResetTarget] = useState<UserProfile | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const activeUser = authUser;
  const supabaseMode = isSupabaseDataMode();

  const refresh = useCallback(async () => {
    setLoading(true);
    setListError(null);
    try {
      if (supabaseMode) {
        const [usersRes, unitsList] = await Promise.all([
          listUsersAction(),
          listOrganizationalUnits(),
        ]);
        if (!usersRes.ok) throw new Error(usersRes.error);
        setUsers(usersRes.data);
        setUnits(unitsList);
        if (isSuperAdminRole(authUser.roleCode)) {
          const quotaRes = await getSuperAdminQuotaAction();
          if (quotaRes.ok) setSaQuota(quotaRes.data);
          else setSaQuota(null);
        } else {
          setSaQuota(null);
        }
      } else {
        const all = DfmStore.getUsers();
        setUsers(
          isSuperAdminRole(authUser.roleCode)
            ? all
            : all.filter((u) => !isSuperAdminRole(u.roleCode))
        );
        setUnits(DfmStore.getUnits());
      }
    } catch (e) {
      setListError(e instanceof Error ? e.message : 'Chargement impossible');
    } finally {
      setLoading(false);
    }
  }, [supabaseMode, authUser.roleCode]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMounted(true);
      void refresh();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const canManage = can(activeUser, 'utilisateur.lire');
  const canCreate = can(activeUser, 'utilisateur.creer');
  const canReset = can(activeUser, 'utilisateur.reinitialiser_mdp');

  const handleOpenUserModal = (userToEdit?: UserProfile) => {
    setUserFormError(null);
    setTemporaryPassword('');
    if (userToEdit) {
      setEditingUser(userToEdit);
      setFullName(userToEdit.fullName);
      setEmail(userToEdit.email);
      setPhone(userToEdit.phone || '');
      setTitle(userToEdit.title || '');
      setRoleCode(
        isSuperAdminRole(userToEdit.roleCode) ? userToEdit.roleCode : userToEdit.roleCode
      );
      setUnitId(userToEdit.unitId);
      setUserActive(userToEdit.active);
    } else {
      setEditingUser(null);
      setFullName('');
      setEmail('');
      setPhone('');
      setTitle('');
      setRoleCode('CHEF_UNITE');
      setUnitId(units[0]?.id ?? 'DFM');
      setUserActive(true);
    }
    setShowUserModal(true);
  };

  useEffect(() => {
    if (openCreateOnLoad && mounted && !loading && !createOpened.current) {
      createOpened.current = true;
      handleOpenUserModal();
    }
  // L’ouverture automatique ne doit se produire qu’une fois après le chargement initial.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openCreateOnLoad, mounted, loading]);

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormError(null);

    if (fullName.trim().length < 3) {
      setUserFormError('Le nom complet doit comporter au moins 3 caractères.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setUserFormError('Adresse email invalide.');
      return;
    }
    if (isSuperAdminRole(roleCode) && !editingUser) {
      setUserFormError(
        'Super Administrateur : création uniquement via script (yarn db:create-super-admin).'
      );
      return;
    }

    setSaving(true);
    try {
      if (!supabaseMode) {
        const newUser: UserProfile = {
          id: editingUser ? editingUser.id : `user-${Date.now()}`,
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          title: title.trim() || undefined,
          roleCode: isSuperAdminRole(roleCode) ? 'ADMIN_SECURITE' : roleCode,
          unitId,
          active: editingUser ? userActive : true,
          hasActiveSignature: editingUser ? editingUser.hasActiveSignature : false,
          directPermissions: [],
        };
        DfmStore.saveUser(newUser);
        setUsers(DfmStore.getUsers());
        setShowUserModal(false);
        return;
      }

      if (editingUser) {
        const res = await updateUserAction({
          userId: editingUser.id,
          fullName: fullName.trim(),
          phone: phone.trim(),
          title: title.trim(),
          roleCode: isSuperAdminRole(editingUser.roleCode) ? 'ADMIN_SECURITE' : roleCode,
          unitId,
          active: userActive,
        });
        if (!res.ok) throw new Error(res.error);
      } else {
        if (!temporaryPassword || temporaryPassword.length < 8) {
          setUserFormError('Mot de passe temporaire : 8 caractères minimum.');
          setSaving(false);
          return;
        }
        const res = await createUserAction({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          title: title.trim(),
          roleCode,
          unitId,
          temporaryPassword,
        });
        if (!res.ok) throw new Error(res.error);
      }
      await refresh();
      setShowUserModal(false);
    } catch (err) {
      setUserFormError(err instanceof Error ? err.message : 'Enregistrement impossible');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleUserActive = async (u: UserProfile) => {
    if (!can(activeUser, 'utilisateur.desactiver') && !can(activeUser, 'utilisateur.modifier')) {
      alert('Permission refusée.');
      return;
    }
    if (!supabaseMode) {
      DfmStore.toggleUserActive(u.id);
      setUsers(DfmStore.getUsers());
      return;
    }
    const res = await updateUserAction({
      userId: u.id,
      fullName: u.fullName,
      phone: u.phone,
      title: u.title,
      roleCode: isSuperAdminRole(u.roleCode) ? 'ADMIN_SECURITE' : u.roleCode,
      unitId: u.unitId,
      active: !u.active,
    });
    if (!res.ok) {
      alert(res.error);
      return;
    }
    await refresh();
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetError(null);
    setResetting(true);
    try {
      if (!supabaseMode) {
        alert('Réinitialisation disponible en mode Supabase uniquement.');
        return;
      }
      const res = await resetUserPasswordAction({
        userId: resetTarget.id,
        newPassword,
      });
      if (!res.ok) throw new Error(res.error);
      alert(`Mot de passe réinitialisé pour ${resetTarget.email}`);
      setResetTarget(null);
      setNewPassword('');
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Échec');
    } finally {
      setResetting(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.unitId.toLowerCase().includes(q);
    const matchesRole = roleFilter === 'ALL' || u.roleCode === roleFilter;
    return matchesSearch && matchesRole;
  });

  if (!canManage) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-3xl p-8 text-center max-w-xl mx-auto my-12">
        <ShieldAlert className="w-12 h-12 text-red-500 mx-auto" />
        <h2 className="text-lg font-bold text-red-800 mt-3">Accès refusé</h2>
        <p className="text-xs text-red-600 mt-1">Permission `utilisateur.lire` requise.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fade-in font-sans">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs">
        <div>
          <div className="flex items-center space-x-2 text-[rgb(79,70,229)] text-xs font-semibold">
            <ShieldAlert className="w-4 h-4" />
            <span>Gestion des Utilisateurs & Habilitations</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight mt-1">
            Répertoire des Agents & Comptes ({users.length})
          </h1>
          <p className="text-slate-500 text-xs mt-0.5 font-normal">
            Création de comptes (hors Super Admin), rôles et réinitialisation des mots de passe.
            {saQuota ? (
              <span className="ml-1 text-slate-600 font-semibold">
                Super Admin : {saQuota.count}/{saQuota.max} (script uniquement)
              </span>
            ) : null}
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => handleOpenUserModal()}
            className="px-4 py-2.5 bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white font-bold text-xs rounded-xl shadow-2xs transition-all flex items-center space-x-2 shrink-0 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Nouveau Compte Utilisateur</span>
          </button>
        )}
      </div>

      {listError && (
        <div className="bg-red-50 border border-red-200 text-red-800 text-xs rounded-2xl px-4 py-3 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /> {listError}
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher (nom, email, unité)…"
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          />
        </div>
        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <Sliders className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
          >
            <option value="ALL">Tous les rôles</option>
            {isSuperAdminRole(activeUser.roleCode) && (
              <option value="SUPER_ADMIN">Super Administrateur</option>
            )}
            <option value="ADMIN_SECURITE">Administrateur</option>
            {ASSIGNABLE_ROLE_CODES.filter((c) => c !== 'ADMIN_SECURITE').map((code) => (
              <option key={code} value={code}>
                {roleLabel(code)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading || !mounted ? (
        <TableSkeleton rows={5} />
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <table className="w-full text-left border-collapse text-xs table-fixed">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-5 w-[32%]">Agent & Contact</th>
                <th className="py-3.5 px-4 w-[16%]">Unité</th>
                <th className="py-3.5 px-4 w-[18%]">Rôle</th>
                <th className="py-3.5 px-4 w-[12%]">Téléphone</th>
                <th className="py-3.5 px-3 text-center w-[8%]">Statut</th>
                <th className="py-3.5 px-4 text-right w-[14%]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredUsers.map((user) => (
                <tr key={user.id} className={!user.active ? 'bg-red-50/20' : ''}>
                  <td className="py-3.5 px-5 min-w-0">
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 block truncate">{user.fullName}</span>
                      <span className="text-[11px] text-slate-500 block truncate">{user.email}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 min-w-0">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-800 border truncate max-w-full">
                      <Building2 className="w-3 h-3 mr-1 text-slate-400 shrink-0" />
                      <span className="truncate">{user.unitId}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-bold text-[rgb(79,70,229)] bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 text-[11px]">
                      {roleLabel(user.roleCode)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px] truncate">
                    {user.phone || '—'}
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => void handleToggleUserActive(user)}
                      className={`inline-flex items-center px-2 py-1 rounded-full text-[10px] font-bold ${
                        user.active
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-red-50 text-red-700 border border-red-200'
                      }`}
                    >
                      {user.active ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                    </button>
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-1">
                    {canReset && (
                      <button
                        type="button"
                        onClick={() => {
                          setResetTarget(user);
                          setNewPassword('');
                          setResetError(null);
                        }}
                        className="p-2 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-xl border border-amber-100 inline-flex"
                        title="Réinitialiser le mot de passe"
                      >
                        <KeyRound className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleOpenUserModal(user)}
                      className="p-2 bg-indigo-50 hover:bg-[rgb(79,70,229)] text-[rgb(79,70,229)] hover:text-white rounded-xl border border-indigo-100 inline-flex"
                      title="Modifier"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showUserModal && mounted &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl p-6 sm:p-7 space-y-5 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-[rgb(79,70,229)]" />
                  {editingUser ? `Modifier : ${editingUser.fullName}` : 'Créer un compte'}
                </h2>
                <button type="button" onClick={() => setShowUserModal(false)} className="p-2 rounded-xl hover:bg-slate-100">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              {userFormError && (
                <div className="bg-red-50 border border-red-200 text-red-800 text-xs rounded-xl px-3 py-2 flex gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" /> {userFormError}
                </div>
              )}

              <form onSubmit={(e) => void handleSaveUser(e)} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-800 mb-1">Nom complet</label>
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Email</label>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={Boolean(editingUser)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Téléphone</label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Rôle</label>
                    {editingUser && isSuperAdminRole(editingUser.roleCode) ? (
                      <div className="px-3.5 py-2.5 bg-amber-50 border border-amber-200 rounded-xl font-bold text-amber-900">
                        Super Administrateur (non modifiable ici)
                      </div>
                    ) : (
                      <select
                        value={roleCode}
                        onChange={(e) => setRoleCode(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                      >
                        {ASSIGNABLE_ROLE_CODES.map((code) => (
                          <option key={code} value={code}>
                            {roleLabel(code)}
                          </option>
                        ))}
                      </select>
                    )}
                    <p className="text-[10px] text-slate-400 mt-1">
                      Super Admin : uniquement via `yarn db:create-super-admin` (max 2).
                    </p>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Unité</label>
                    <select
                      value={unitId}
                      onChange={(e) => setUnitId(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    >
                      {units.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.code} — {u.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-800 mb-1">Titre / fonction</label>
                    <input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                  {!editingUser && (
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-800 mb-1">
                        Mot de passe temporaire
                      </label>
                      <input
                        type="text"
                        value={temporaryPassword}
                        onChange={(e) => setTemporaryPassword(e.target.value)}
                        minLength={8}
                        required
                        placeholder="Min. 8 caractères — à communiquer à l’agent"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                      />
                    </div>
                  )}
                  {editingUser && (
                    <label className="sm:col-span-2 inline-flex items-center gap-2 font-bold text-slate-800">
                      <input
                        type="checkbox"
                        checked={userActive}
                        onChange={(e) => setUserActive(e.target.checked)}
                      />
                      Compte actif
                    </label>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowUserModal(false)}
                    className="px-4 py-2.5 border border-slate-200 rounded-xl font-semibold"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2.5 bg-[rgb(79,70,229)] text-white font-bold rounded-xl inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <Save className="w-4 h-4" />
                    {saving ? 'Enregistrement…' : 'Enregistrer'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {resetTarget && mounted &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-slate-900/60 flex items-center justify-center p-4">
            <form
              onSubmit={(e) => void handleResetPassword(e)}
              className="bg-white rounded-3xl max-w-md w-full border shadow-2xl p-6 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-amber-700" />
                  Réinitialiser le mot de passe
                </h3>
                <button type="button" onClick={() => setResetTarget(null)} className="p-1 hover:bg-slate-100 rounded-lg">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-slate-500">
                Compte : <strong>{resetTarget.fullName}</strong> ({resetTarget.email})
              </p>
              {resetError && (
                <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl px-3 py-2">
                  {resetError}
                </div>
              )}
              <input
                type="text"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nouveau mot de passe (min. 8)"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setResetTarget(null)} className="px-3 py-2 border rounded-xl">
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={resetting}
                  className="px-4 py-2 bg-amber-600 text-white font-bold rounded-xl disabled:opacity-60"
                >
                  {resetting ? '…' : 'Réinitialiser'}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
}
