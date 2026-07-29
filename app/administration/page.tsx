'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { DfmStore } from '@/lib/mock-store';
import { roleLabel } from '@/lib/role-labels';
import { ScopeType, UserPermission, UserProfile, OrganizationalUnit } from '@/lib/types';
import {
  ShieldAlert,
  Plus,
  Trash2,
  UserPlus,
  X,
  Edit,
  AlertCircle,
  Save,
  CheckCircle,
  XCircle,
  Building2,
  Mail,
  Phone,
  Search,
  Sliders,
  ShieldCheck,
  User
} from 'lucide-react';

export default function AdministrationPage() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [units, setUnits] = useState<OrganizationalUnit[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const timer = setTimeout(() => {
      const active = DfmStore.getCurrentUser();
      setCurrentUser(active);
      setUsers(DfmStore.getUsers());
      setUnits(DfmStore.getUnits());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const activeUser = currentUser || DfmStore.getInitialUser();

  // User Form & Permissions Modal state
  const [showUserModal, setShowUserModal] = useState(false);
  const [activeModalTab, setActiveModalTab] = useState<'INFO' | 'PERMISSIONS'>('INFO');
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  
  // User Form fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [title, setTitle] = useState('');
  const [roleCode, setRoleCode] = useState('CHEF_UNITE');
  const [unitId, setUnitId] = useState('DIV_FINANCES');
  const [userFormError, setUserFormError] = useState<string | null>(null);

  // Permission Grant Form state (Inside Modal)
  const [directPermissions, setDirectPermissions] = useState<UserPermission[]>([]);
  const [permCode, setPermCode] = useState('courrier.entrant.exporter');
  const [effect, setEffect] = useState<'ALLOW' | 'DENY'>('ALLOW');
  const [scope, setScope] = useState<ScopeType>('ORGANIZATION');
  const [reason, setReason] = useState('Délégation exceptionnelle temporaire');

  const handleOpenUserModal = (userToEdit?: UserProfile) => {
    setUserFormError(null);
    setActiveModalTab('INFO');

    if (userToEdit) {
      setEditingUser(userToEdit);
      setFullName(userToEdit.fullName);
      setEmail(userToEdit.email);
      setPhone(userToEdit.phone || '+223 76 00 11 22');
      setTitle(userToEdit.title || '');
      setRoleCode(userToEdit.roleCode);
      setUnitId(userToEdit.unitId);
      setDirectPermissions(DfmStore.getDirectPermissions(userToEdit.id));
    } else {
      setEditingUser(null);
      setFullName('');
      setEmail('');
      setPhone('+223 76 00 11 22');
      setTitle('');
      setRoleCode('CHEF_UNITE');
      setUnitId('DIV_FINANCES');
      setDirectPermissions([]);
    }
    setShowUserModal(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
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

    const newUser: UserProfile = {
      id: editingUser ? editingUser.id : `user-${Date.now()}`,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      title: title.trim() || undefined,
      roleCode: roleCode as any,
      unitId,
      active: editingUser ? editingUser.active : true,
      hasActiveSignature: editingUser ? editingUser.hasActiveSignature : false,
      signatureUrl: editingUser?.signatureUrl,
      directPermissions: editingUser ? editingUser.directPermissions : [],
    };

    DfmStore.saveUser(newUser);
    setUsers(DfmStore.getUsers());
    setShowUserModal(false);
  };

  const handleToggleUserActive = (uId: string) => {
    DfmStore.toggleUserActive(uId);
    setUsers(DfmStore.getUsers());
  };

  const handleAddPermission = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || !permCode) return;

    DfmStore.addDirectPermission(editingUser.id, {
      permissionCode: permCode,
      effect,
      scope,
      reason,
      grantedBy: activeUser.fullName,
    });

    setDirectPermissions(DfmStore.getDirectPermissions(editingUser.id));
    setUsers(DfmStore.getUsers());
  };

  const handleRemovePermission = (code: string) => {
    if (!editingUser) return;
    DfmStore.removeDirectPermission(editingUser.id, code);
    setDirectPermissions(DfmStore.getDirectPermissions(editingUser.id));
    setUsers(DfmStore.getUsers());
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.unitId.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRole = roleFilter === 'ALL' || u.roleCode === roleFilter;

    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fade-in font-sans">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs">
        <div>
          <div className="flex items-center space-x-2 text-[rgb(79,70,229)] text-xs font-semibold">
            <ShieldAlert className="w-4 h-4 text-[rgb(79,70,229)]" />
            <span>Gestion des Utilisateurs & Habilitations</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight mt-1">
            Répertoire des Agents & Comptes ({users.length})
          </h1>
          <p className="text-slate-500 text-xs mt-0.5 font-normal">
            Création de comptes, affectation des rôles et dérogations de permissions.
          </p>
        </div>

        <button
          onClick={() => handleOpenUserModal()}
          className="px-4 py-2.5 bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white font-bold text-xs rounded-xl shadow-2xs transition-all flex items-center space-x-2 shrink-0 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>+ Nouveau Compte Utilisateur</span>
        </button>
      </div>

      {/* Search and Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher un utilisateur (Nom, email, unité)..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[rgb(79,70,229)]"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <Sliders className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="text-xs text-slate-500 font-semibold shrink-0">Filtrer par rôle :</span>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold outline-none focus:border-[rgb(79,70,229)]"
          >
            <option value="ALL">Tous les Rôles ({users.length})</option>
            <option value="SUPER_ADMIN">Super Administrateur</option>
            <option value="DIRECTRICE">Directrice DFM</option>
            <option value="DFM_ADJOINT">DFM Adjoint</option>
            <option value="SECRETAIRE_COURRIER">Secrétaire Courrier</option>
            <option value="CHEF_UNITE">Chef de Division / Unité</option>
            <option value="AGENT_TRAITEMENT">Agent de Traitement</option>
          </select>
        </div>
      </div>

      {/* FULL-WIDTH RESPONSIVE HORIZONTAL TABLE WITHOUT OVERFLOW */}
      {!mounted || users.length === 0 ? (
        <TableSkeleton rows={5} />
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <table className="w-full text-left border-collapse text-xs table-fixed">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="py-3.5 px-5 w-[34%]">Agent & Contact</th>
              <th className="py-3.5 px-4 w-[18%]">Unité Administrative</th>
              <th className="py-3.5 px-4 w-[22%]">Rôle Systémique</th>
              <th className="py-3.5 px-4 w-[15%]">Téléphone</th>
              <th className="py-3.5 px-3 text-center w-[6%]">Statut</th>
              <th className="py-3.5 px-4 text-right w-[5%]">Edit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {filteredUsers.map((user) => (
              <tr
                key={user.id}
                className={`hover:bg-slate-50/80 transition-colors ${
                  !user.active ? 'bg-red-50/20' : ''
                }`}
              >
                {/* Agent & Email */}
                <td className="py-3.5 px-5 min-w-0">
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 text-[rgb(79,70,229)] flex items-center justify-center font-extrabold text-xs shrink-0">
                      {user.avatarUrl ? (
                        <img src={user.avatarUrl} alt="" className="w-full h-full object-cover rounded-xl" />
                      ) : (
                        user.fullName.charAt(0)
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="font-bold text-slate-900 block truncate" title={user.fullName}>
                        {user.fullName}
                      </span>
                      <span className="text-[11px] text-slate-500 block truncate font-normal">
                        {user.email}
                      </span>
                    </div>
                  </div>
                </td>

                {/* Unit */}
                <td className="py-3.5 px-4 min-w-0">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-200/60 truncate max-w-full">
                    <Building2 className="w-3 h-3 mr-1 text-slate-400 shrink-0" />
                    <span className="truncate">{user.unitId}</span>
                  </span>
                </td>

                {/* Role Label */}
                <td className="py-3.5 px-4 min-w-0">
                  <span className="font-bold text-[rgb(79,70,229)] bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 inline-block text-[11px] truncate max-w-full">
                    {user.title || roleLabel(user.roleCode)}
                  </span>
                </td>

                {/* Phone */}
                <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px] truncate">
                  {user.phone || '+223 76 00 11 22'}
                </td>

                {/* Status Toggle */}
                <td className="py-3.5 px-3 text-center shrink-0">
                  <button
                    onClick={() => handleToggleUserActive(user.id)}
                    className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                      user.active
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                        : 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                    }`}
                    title={user.active ? 'Désactiver le compte' : 'Activer le compte'}
                  >
                    {user.active ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                  </button>
                </td>

                {/* Clean Icon-Only Action Button with Tooltip */}
                <td className="py-3.5 px-4 text-right shrink-0">
                  <button
                    onClick={() => handleOpenUserModal(user)}
                    className="p-2 bg-indigo-50 hover:bg-[rgb(79,70,229)] text-[rgb(79,70,229)] hover:text-white rounded-xl border border-indigo-100 shadow-2xs transition-all cursor-pointer inline-flex items-center justify-center"
                    title="Modifier l'utilisateur & permissions"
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

      {/* REACT PORTAL FULL-SCREEN MODAL (Attached to document.body, z-[9999]) */}
      {showUserModal && mounted && createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in font-sans">
          <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl p-6 sm:p-7 space-y-5 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                  <UserPlus className="w-5 h-5 text-[rgb(79,70,229)]" />
                  <span>{editingUser ? `Modifier le Compte : ${editingUser.fullName}` : 'Créer un Compte Utilisateur'}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">Mettez à jour les coordonnées administratives et les permissions spécifiques.</p>
              </div>
              <button
                onClick={() => setShowUserModal(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs if Editing */}
            {editingUser && (
              <div className="flex items-center space-x-2 border-b border-slate-200 pb-2 text-xs font-bold">
                <button
                  onClick={() => setActiveModalTab('INFO')}
                  className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
                    activeModalTab === 'INFO'
                      ? 'bg-[rgb(79,70,229)] text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Informations Compte
                </button>
                <button
                  onClick={() => setActiveModalTab('PERMISSIONS')}
                  className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
                    activeModalTab === 'PERMISSIONS'
                      ? 'bg-[rgb(79,70,229)] text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Permissions & Dérogations ({directPermissions.length})
                </button>
              </div>
            )}

            {userFormError && (
              <div className="p-3.5 bg-red-50 text-red-700 text-xs rounded-2xl border border-red-200 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{userFormError}</span>
              </div>
            )}

            {/* TAB 1: User Profile Info Form */}
            {activeModalTab === 'INFO' && (
              <form onSubmit={handleSaveUser} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Nom Complet de l&apos;Utilisateur *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="ex: M. Souleymane DIARRA"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)] font-medium"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Email Officiel *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="agent@mtfpds.gov.ml"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)] font-medium"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Numéro de Téléphone</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+223 76 00 11 22"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)] font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Rôle d&apos;Accès Systémique</label>
                    <select
                      value={roleCode}
                      onChange={(e) => setRoleCode(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)] font-medium"
                    >
                      <option value="SUPER_ADMIN">Super Administrateur</option>
                      <option value="DIRECTRICE">Directrice DFM</option>
                      <option value="DFM_ADJOINT">DFM Adjoint</option>
                      <option value="SECRETAIRE_COURRIER">Secrétaire du Registre</option>
                      <option value="CHEF_UNITE">Chef de Division / Unité</option>
                      <option value="AGENT_TRAITEMENT">Agent de Traitement</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Unité de Rattachement</label>
                    <select
                      value={unitId}
                      onChange={(e) => setUnitId(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)] font-medium"
                    >
                      {units.map((u) => (
                        <option key={u.id} value={u.id}>{u.code} - {u.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">Titre / Fonction Officielle (Optionnel)</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="ex: Chef de la Division Finances"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)]"
                  />
                </div>

                <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowUserModal(false)}
                    className="px-4 py-2.5 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-semibold"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white font-bold rounded-xl shadow-2xs transition-all flex items-center space-x-1.5 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Enregistrer l&apos;Utilisateur</span>
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: Direct Permissions & Override Manager */}
            {activeModalTab === 'PERMISSIONS' && editingUser && (
              <div className="space-y-5 text-xs">
                {/* Form to Grant / Deny Override */}
                <form onSubmit={handleAddPermission} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                  <span className="font-bold text-slate-900 block">Ajouter une Dérogation Directe (ALLOW / DENY)</span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Code Permission</label>
                      <select
                        value={permCode}
                        onChange={(e) => setPermCode(e.target.value)}
                        className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs"
                      >
                        <option value="courrier.entrant.exporter">courrier.entrant.exporter</option>
                        <option value="courrier.examiner">courrier.examiner</option>
                        <option value="courrier.reouvrir">courrier.reouvrir</option>
                        <option value="signature.appliquer">signature.appliquer</option>
                        <option value="audit.exporter">audit.exporter</option>
                        <option value="courrier.sortant.expedier">courrier.sortant.expedier</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Effet (ALLOW / DENY)</label>
                      <select
                        value={effect}
                        onChange={(e) => setEffect(e.target.value as any)}
                        className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                      >
                        <option value="ALLOW">ALLOW (Accorder)</option>
                        <option value="DENY">DENY (Interdire)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Motif de la Dérogation</label>
                    <input
                      type="text"
                      required
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Justification administrative..."
                      className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs"
                    />
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white font-bold rounded-xl text-xs shadow-2xs transition-all flex items-center space-x-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Attribuer la Dérogation</span>
                    </button>
                  </div>
                </form>

                {/* List of active direct permissions */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-slate-800">Permissions Directes Appliquées ({directPermissions.length})</h3>
                  {directPermissions.length === 0 ? (
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-slate-400 text-xs text-center font-normal">
                      Aucune dérogation spécifique sur ce compte. Les règles par défaut du rôle s&apos;appliquent.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {directPermissions.map((perm) => (
                        <div
                          key={perm.permissionCode}
                          className="p-3 bg-white rounded-2xl border border-slate-200 flex items-center justify-between text-xs shadow-2xs"
                        >
                          <div className="space-y-0.5 min-w-0 pr-2">
                            <div className="flex items-center space-x-2">
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                perm.effect === 'ALLOW' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
                              }`}>
                                {perm.effect}
                              </span>
                              <span className="font-mono font-bold text-slate-900 truncate">{perm.permissionCode}</span>
                            </div>
                            <p className="text-[11px] text-slate-500 italic truncate">&quot;{perm.reason}&quot; par {perm.grantedBy}</p>
                          </div>

                          <button
                            onClick={() => handleRemovePermission(perm.permissionCode)}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors shrink-0"
                            title="Révoquer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-end pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowUserModal(false)}
                    className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs cursor-pointer"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
