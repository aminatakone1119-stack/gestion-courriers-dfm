'use client';
import type { CourierDeadlineState, CourierTrackingFilters, CourierTrackingSort } from '@/lib/courier-tracking';
import type { CourierStatus, OrganizationalUnit, PriorityLevel } from '@/lib/types';
import { getCourierDisplayStatus } from '@/lib/courier-display-status';

const STATUSES: CourierStatus[] = ['ENREGISTRE','A_EXAMINER','IMPUTE','EN_TRAITEMENT','RETOUR_SECRETARIAT','EN_ATTENTE_SIGNATURE','PRET_EXPEDITION','TRANSMIS_UNITES','TERMINE','REJETE','ARCHIVE'];

export function TrackingFilters({filters,units,role,onChange,onReset}:{filters:CourierTrackingFilters;units:OrganizationalUnit[];role:string;onChange:(patch:Partial<CourierTrackingFilters>)=>void;onReset:()=>void}){
  const control='rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700';
  return <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3"><div className="flex flex-wrap gap-2">
    <select className={control} value={filters.direction??'ALL'} onChange={e=>onChange({direction:e.target.value as CourierTrackingFilters['direction'],page:1})}><option value="ALL">Entrants et sortants</option><option value="ENTRANT">Entrants</option><option value="SORTANT">Sortants</option></select>
    <select className={control} value={filters.status??'ALL'} onChange={e=>onChange({status:e.target.value as CourierStatus|'ALL',page:1})}><option value="ALL">Tous les statuts</option>{STATUSES.map(status=><option key={status} value={status}>{getCourierDisplayStatus({courier:{status},role})}</option>)}</select>
    <select className={control} value={filters.unitId??''} onChange={e=>onChange({unitId:e.target.value||undefined,page:1})}><option value="">Toutes les unités</option>{units.filter(u=>u.active).map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select>
    <select className={control} value={filters.priority??'ALL'} onChange={e=>onChange({priority:e.target.value as PriorityLevel|'ALL',page:1})}><option value="ALL">Toutes priorités</option><option value="NORMALE">Normale</option><option value="URGENTE">Urgente</option><option value="TRES_URGENTE">Très urgente</option></select>
    <select className={control} value={filters.deadlineState??'ALL'} onChange={e=>onChange({deadlineState:e.target.value as CourierDeadlineState,page:1})}><option value="ALL">Toutes échéances</option><option value="NONE">Sans échéance</option><option value="UPCOMING">À venir</option><option value="TODAY">Aujourd’hui</option><option value="OVERDUE">En retard</option></select>
    <select className={control} value={filters.sort??'RECENT'} onChange={e=>onChange({sort:e.target.value as CourierTrackingSort,page:1})}><option value="RECENT">Plus récents</option><option value="OLDEST">Plus anciens</option><option value="DEADLINE">Échéance proche</option><option value="PRIORITY">Priorité</option><option value="LAST_ACTIVITY">Dernière activité</option></select>
    <button type="button" onClick={onReset} className="rounded-xl px-3 py-2 text-xs font-bold text-slate-500 hover:bg-white">Réinitialiser</button>
  </div></section>;
}
