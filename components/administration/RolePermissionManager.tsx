'use client';

import { useEffect, useMemo, useState } from 'react';
import { KeyRound, Loader2, Save, ShieldCheck } from 'lucide-react';
import { listAccessControlAction, updateRolePermissionsAction, type AccessControlData } from '@/app/actions/access-control';
import { ADMIN_SECURITY_PERMISSION_ALLOWLIST } from '@/lib/authorization/can';

export function RolePermissionManager() {
  const [data, setData] = useState<AccessControlData | null>(null);
  const [roleId, setRoleId] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void listAccessControlAction().then((result) => {
      if (result.ok) {
        setData(result.data);
        const first = result.data.roles[0];
        if (first) { setRoleId(first.id); setSelected(first.permissions); }
      } else setMessage(result.error);
      setLoading(false);
    });
  }, []);

  const role = data?.roles.find((item) => item.id === roleId);
  const groups = useMemo(() => {
    const map = new Map<string, AccessControlData['permissions']>();
    for (const permission of data?.permissions ?? []) {
      map.set(permission.domain, [...(map.get(permission.domain) ?? []), permission]);
    }
    return [...map.entries()];
  }, [data]);
  const adminAllowlist = new Set<string>(ADMIN_SECURITY_PERMISSION_ALLOWLIST);

  const chooseRole = (nextRoleId: string) => {
    setRoleId(nextRoleId);
    setSelected(data?.roles.find((item) => item.id === nextRoleId)?.permissions ?? []);
    setMessage(null);
  };

  const toggle = (code: string) => {
    setSelected((current) => current.includes(code) ? current.filter((item) => item !== code) : [...current, code]);
  };

  const save = async () => {
    if (!role) return;
    setSaving(true); setMessage(null);
    const result = await updateRolePermissionsAction({ roleId: role.id, permissionCodes: selected });
    if (result.ok) {
      setData((current) => current ? ({
        ...current,
        roles: current.roles.map((item) => item.id === role.id ? { ...item, permissions: selected } : item),
      }) : current);
      setMessage('Droits du rôle enregistrés.');
    } else setMessage(result.error);
    setSaving(false);
  };

  if (loading) return <div className="rounded-3xl border bg-white p-6 text-xs text-slate-500"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Chargement des rôles et droits…</div>;

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[rgb(79,70,229)]"><ShieldCheck className="h-4 w-4" />Rôles et droits</div>
          <p className="mt-1 text-xs text-slate-500">Sélectionnez un rôle puis définissez précisément ses autorisations.</p>
        </div>
        <select value={roleId} onChange={(event) => chooseRole(event.target.value)} className="min-w-64 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold">
          {(data?.roles ?? []).map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </div>

      {role && <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
        <div className="flex items-center gap-2"><KeyRound className="h-4 w-4 text-indigo-600" /><strong className="text-sm text-slate-900">{role.label}</strong><code className="text-[10px] text-slate-500">{role.code}</code></div>
        {role.description && <p className="mt-1 text-xs text-slate-600">{role.description}</p>}
      </div>}

      <div className="grid gap-4 lg:grid-cols-2">
        {groups.map(([domain, permissions]) => (
          <fieldset key={domain} className="rounded-2xl border border-slate-200 p-4">
            <legend className="px-2 text-xs font-extrabold uppercase text-slate-600">{domain}</legend>
            <div className="space-y-2">
              {permissions.map((permission) => {
                const disabled = role?.code === 'SUPER_ADMIN' || (role?.code === 'ADMIN_SECURITE' && !adminAllowlist.has(permission.code));
                return <label key={permission.code} className={`flex items-start gap-2 rounded-xl p-2 text-xs ${disabled ? 'opacity-40' : 'hover:bg-slate-50 cursor-pointer'}`}>
                  <input type="checkbox" className="mt-0.5" checked={selected.includes(permission.code)} disabled={disabled} onChange={() => toggle(permission.code)} />
                  <span><span className="block font-bold text-slate-800">{permission.description}</span><code className="text-[10px] text-slate-400">{permission.code}</code></span>
                </label>;
              })}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3 border-t pt-4">
        <p className={`text-xs ${message?.includes('enregistrés') ? 'text-emerald-700' : 'text-red-700'}`}>{message}</p>
        <button type="button" disabled={saving || role?.code === 'SUPER_ADMIN'} onClick={() => void save()} className="inline-flex items-center gap-2 rounded-xl bg-[rgb(79,70,229)] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"><Save className="h-4 w-4" />{saving ? 'Enregistrement…' : 'Enregistrer les droits'}</button>
      </div>
    </section>
  );
}
