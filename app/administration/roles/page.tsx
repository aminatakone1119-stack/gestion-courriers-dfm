import { RolePermissionManager } from '@/components/administration/RolePermissionManager';

export default function RolesPage() {
  return <div className="mx-auto max-w-7xl space-y-3">
    <header><p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">Administration</p><h1 className="text-lg font-bold text-slate-900">Rôles & permissions</h1><p className="text-xs text-slate-500">Consultez les rôles et leurs autorisations avec des libellés compréhensibles.</p></header>
    <RolePermissionManager />
  </div>;
}
