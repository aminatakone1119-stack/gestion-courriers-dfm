'use client';

import React, { useEffect, useState } from 'react';
import { DfmStore } from '@/lib/mock-store';
import { INITIAL_ROLES } from '@/lib/constants';
import { AuditLogEntry, ScopeType, UserPermission, UserProfile, OrganizationalUnit } from '@/lib/types';
import {
  ShieldAlert,
  UserCheck,
  Plus,
  Trash2,
  ListFilter,
  Eye,
  Lock,
  Unlock,
  KeyRound,
  History,
  UserPlus,
  X,
  Edit,
  AlertCircle,
  Save,
  CheckCircle,
  XCircle
} from 'lucide-react';

export default function AdministrationPage() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [units, setUnits] = useState<OrganizationalUnit[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('user-directrice');
  const [directPermissions, setDirectPermissions] = useState<UserPermission[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const active = DfmStore.getCurrentUser();
      setCurrentUser(active);
      const allUsers = DfmStore.getUsers();
      setUsers(allUsers);
      setUnits(DfmStore.getUnits());
      if (allUsers.length > 0) setSelectedUserId(allUsers[0].id);
      setAuditLogs(DfmStore.getAuditLogs());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const activeUser = currentUser || DfmStore.getInitialUser();

  // User Form Modal state
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [roleCode, setRoleCode] = useState('CHEF_UNITE');
  const [unitId, setUnitId] = useState('DIV_FINANCES');
  const [userFormError, setUserFormError] = useState<string | null>(null);

  // Permission Grant Form state
  const [permCode, setPermCode] = useState('courrier.entrant.exporter');
  const [effect, setEffect] = useState<'ALLOW' | 'DENY'>('ALLOW');
  const [scope, setScope] = useState<ScopeType>('ORGANIZATION');
  const [reason, setReason] = useState('Délégation exceptionnelle temporaire');

  const refreshPermissions = (uId: string) => {
    setSelectedUserId(uId);
    setDirectPermissions(DfmStore.getDirectPermissions(uId));
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      const active = DfmStore.getCurrentUser();
      setCurrentUser(active);
      setAuditLogs(DfmStore.getAuditLogs());
      setUsers(DfmStore.getUsers());
      setUnits(DfmStore.getUnits());
      setDirectPermissions(DfmStore.getDirectPermissions(selectedUserId));
    }, 0);
    return () => clearTimeout(timer);
  }, [selectedUserId]);

  // Open User Modal
  const handleOpenUserModal = (userToEdit?: UserProfile) => {
    setUserFormError(null);
    if (userToEdit) {
      setEditingUser(userToEdit);
      setFullName(userToEdit.fullName);
      setEmail(userToEdit.email);
      setPhone(userToEdit.phone || '+223 20 22 45 00');
      setRoleCode(userToEdit.roleCode);
      setUnitId(userToEdit.unitId);
    } else {
      setEditingUser(null);
      setFullName('');
      setEmail('');
      setPhone('+223 ');
      setRoleCode('CHEF_UNITE');
      setUnitId('DIV_FINANCES');
    }
    setShowUserModal(true);
  };

  // Save User
  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormError(null);

    // Regex Validation: Name
    if (fullName.trim().length < 3) {
      setUserFormError('Le nom complet doit comporter au moins 3 caractères.');
      return;
    }

    // Regex Validation: Email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setUserFormError('Adresse email invalide (ex: nom.prenom@mtfpds.gov.ml).');
      return;
    }

    // Regex Validation: Phone (+223 XX XX XX XX or 8 digits)
    const phoneRegex = /^\+223\s?[0-9]{2}\s?[0-9]{2}\s?[0-9]{2}\s?[0-9]{2}$/;
    if (phone.trim() && !phoneRegex.test(phone.trim())) {
      setUserFormError('Numéro de téléphone Mali invalide. Format attendu: +223 20 22 45 10');
      return;
    }

    const newUser: UserProfile = {
      id: editingUser ? editingUser.id : `user-${Date.now()}`,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      roleCode: roleCode as any,
      unitId,
      active: editingUser ? editingUser.active : true,
      hasActiveSignature: editingUser ? editingUser.hasActiveSignature : false,
      signatureUrl: editingUser?.signatureUrl,
      directPermissions: editingUser ? editingUser.directPermissions : [],
    };

    DfmStore.saveUser(newUser);
    setUsers(DfmStore.getUsers());
    setAuditLogs(DfmStore.getAuditLogs());
    setShowUserModal(false);
  };

  const handleToggleUserActive = (uId: string) => {
    DfmStore.toggleUserActive(uId);
    setUsers(DfmStore.getUsers());
    setAuditLogs(DfmStore.getAuditLogs());
  };

  const handleAddPermission = (e: React.FormEvent) => {
    e.preventDefault();
    if (!permCode) return;

    DfmStore.addDirectPermission(selectedUserId, {
      permissionCode: permCode,
      effect,
      scope,
      reason,
      grantedBy: activeUser.fullName,
    });

    refreshPermissions(selectedUserId);
    setAuditLogs(DfmStore.getAuditLogs());
  };

  const handleRemovePermission = (code: string) => {
    DfmStore.removeDirectPermission(selectedUserId, code);
    refreshPermissions(selectedUserId);
    setAuditLogs(DfmStore.getAuditLogs());
  };

  const selectedUserObj = users.find(u => u.id === selectedUserId) || users[0];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
        <div>
          <div className="flex items-center space-x-2 text-[#EC4887] text-xs font-semibold">
            <ShieldAlert className="w-4 h-4 text-[#6971B0]" />
            <span>Sécurité & Contrôle d&apos;Accès Matrice RBAC</span>
          </div>
          <h1 className="text-xl font-bold text-[#2F3A4C] tracking-tight mt-1">
            Gestion des Agents & Permissions Directes
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Création de comptes, affectation d&apos;unités, dérogations ALLOW/DENY et journal d&apos;audit immuable.
          </p>
        </div>

        <button
          onClick={() => handleOpenUserModal()}
          className="px-4 py-2 bg-[#EC4887] hover:bg-pink-600 text-white font-semibold text-xs rounded-xl shadow-md transition-all flex items-center space-x-2 shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Nouveau Compte Agent</span>
        </button>
      </div>

      {/* Main Split: User Picker & Direct Permissions Manager */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* User Selection List (4 cols) */}
        <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Agents DFM ({users.length})</h3>
          </div>
          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {users.map((user) => {
              const isSelected = user.id === selectedUserId;
              return (
                <div
                  key={user.id}
                  className={`w-full p-3 rounded-xl border text-xs transition-all flex items-center justify-between ${
                    isSelected
                      ? 'bg-gradient-to-r from-[#2F3A4C] to-[#6971B0] text-white border-[#2F3A4C] shadow-md font-semibold'
                      : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <button
                    onClick={() => refreshPermissions(user.id)}
                    className="text-left flex-1"
                  >
                    <p className="font-bold flex items-center space-x-1.5">
                      <span>{user.fullName}</span>
                      {!user.active && (
                        <span className="text-[9px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-bold">Inactif</span>
                      )}
                    </p>
                    <p className={`text-[10px] ${isSelected ? 'text-pink-200' : 'text-slate-500'}`}>{user.roleCode} - {user.unitId}</p>
                  </button>

                  <div className="flex items-center space-x-1 ml-2">
                    <button
                      onClick={() => handleOpenUserModal(user)}
                      className={`p-1 transition-colors ${isSelected ? 'text-pink-200 hover:text-white' : 'text-slate-400 hover:text-[#6971B0]'}`}
                      title="Modifier le compte"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleToggleUserActive(user.id)}
                      className={`p-1 transition-colors ${
                        user.active
                          ? isSelected ? 'text-emerald-300' : 'text-emerald-600'
                          : isSelected ? 'text-red-300' : 'text-red-500'
                      }`}
                      title={user.active ? 'Désactiver le compte' : 'Activer le compte'}
                    >
                      {user.active ? <CheckCircle className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Permissions Form & Active Overrides (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase">Matrice RBAC - Dérogations de</span>
                <h2 className="text-sm font-bold text-[#2F3A4C]">{selectedUserObj?.fullName}</h2>
              </div>
              <span className="text-xs font-mono font-bold bg-[#F6E6EF] text-[#EC4887] px-2.5 py-1 rounded-lg">
                Rôle: {selectedUserObj?.roleCode} ({selectedUserObj?.unitId})
              </span>
            </div>

            {/* Grant/Deny Form */}
            <form onSubmit={handleAddPermission} className="bg-[#F6E6EF]/30 p-4 rounded-xl border border-[#EC4887]/20 space-y-3 text-xs">
              <span className="font-bold text-[#2F3A4C] block">Accorder ou Refuser une Permission Spécifique</span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Code Permission</label>
                  <select
                    value={permCode}
                    onChange={(e) => setPermCode(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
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
                  <label className="font-medium text-slate-700 block mb-1">Effet (Allow / Deny)</label>
                  <select
                    value={effect}
                    onChange={(e) => setEffect(e.target.value as any)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-bold"
                  >
                    <option value="ALLOW">ALLOW (Accorder explicitement)</option>
                    <option value="DENY">DENY (Interdire formellement)</option>
                  </select>
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">Périmètre (Scope)</label>
                  <select
                    value={scope}
                    onChange={(e) => setScope(e.target.value as ScopeType)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                  >
                    <option value="ORGANIZATION">ORGANIZATION (Toute la DFM)</option>
                    <option value="UNIT">UNIT (Son unité principale)</option>
                    <option value="ASSIGNED">ASSIGNED (Dossiers assignés uniquement)</option>
                  </select>
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">Motif justificatif</label>
                  <input
                    type="text"
                    required
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#6971B0] hover:bg-indigo-700 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center space-x-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Enregistrer la Dérogation</span>
                </button>
              </div>
            </form>

            {/* List of Direct Overrides */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-[#2F3A4C] block">Dérogations Directes Actives</span>
              {directPermissions.length === 0 ? (
                <p className="text-slate-400 text-xs italic bg-slate-50 p-3 rounded-lg border">
                  Aucune permission directe attribuée. Cet agent possède exactement les droits de son rôle ({selectedUserObj?.roleCode}).
                </p>
              ) : (
                <div className="space-y-2">
                  {directPermissions.map((p) => (
                    <div
                      key={p.permissionCode}
                      className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center space-x-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              p.effect === 'DENY' ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'
                            }`}
                          >
                            {p.effect}
                          </span>
                          <span className="font-mono font-bold text-[#2F3A4C]">{p.permissionCode}</span>
                          <span className="text-[10px] text-slate-500 font-medium">Scope: {p.scope}</span>
                        </div>
                        {p.reason && <p className="text-[11px] text-slate-500 italic">Motif: {p.reason}</p>}
                      </div>

                      <button
                        onClick={() => handleRemovePermission(p.permissionCode)}
                        className="p-1.5 text-slate-400 hover:text-red-600 transition-colors"
                        title="Révoquer la dérogation"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Create/Edit User Account */}
      {showUserModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-[#2F3A4C] flex items-center space-x-2">
                <UserPlus className="w-4 h-4 text-[#EC4887]" />
                <span>{editingUser ? 'Modifier le Compte Agent' : 'Créer un Compte Agent DFM'}</span>
              </h2>
              <button onClick={() => setShowUserModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            {userFormError && (
              <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{userFormError}</span>
              </div>
            )}

            <form onSubmit={handleSaveUser} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#2F3A4C] mb-1">Nom Complet de l&apos;Agent</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="ex: M. Souleymane DIARRA"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#6971B0]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[#2F3A4C] mb-1">Email Institutionnel</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="agent@mtfpds.gov.ml"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#6971B0]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#2F3A4C] mb-1">Téléphone (Format: +223 ...)</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+223 20 22 45 10"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#6971B0]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[#2F3A4C] mb-1">Rôle Métier (RBAC)</label>
                  <select
                    value={roleCode}
                    onChange={(e) => setRoleCode(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#6971B0]"
                  >
                    {INITIAL_ROLES.map((r) => (
                      <option key={r.code} value={r.code}>{r.label} ({r.code})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#2F3A4C] mb-1">Unité d&apos;Affectation</label>
                  <select
                    value={unitId}
                    onChange={(e) => setUnitId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#6971B0]"
                  >
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>{u.code} - {u.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#EC4887] hover:bg-pink-600 text-white font-semibold rounded-xl shadow-md transition-all flex items-center space-x-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>Enregistrer le Compte</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Audit Log Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <History className="w-5 h-5 text-[#EC4887]" />
            <h2 className="text-sm font-bold text-[#2F3A4C]">Journal d&apos;Audit Immuable de l&apos;Application</h2>
          </div>
          <span className="text-xs text-slate-500 font-mono">{auditLogs.length} événements enregistrés</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-100">
              <tr>
                <th className="p-3">Horodatage</th>
                <th className="p-3">Acteur</th>
                <th className="p-3">Action</th>
                <th className="p-3">Cible</th>
                <th className="p-3">Détails de l&apos;opération</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="p-3 font-mono text-slate-500 whitespace-nowrap">{log.timestamp.replace('T', ' ').substring(0, 19)}</td>
                  <td className="p-3 text-[#2F3A4C] font-bold">{log.actorName}</td>
                  <td className="p-3">
                    <span className="font-mono text-[10px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded border border-slate-200">
                      {log.action}
                    </span>
                  </td>
                  <td className="p-3 text-slate-600 font-mono text-[11px]">{log.resourceType}:{log.resourceId}</td>
                  <td className="p-3 text-slate-700">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
