'use client';
import type { CourierTrackingResponse } from '@/lib/courier-tracking';

export function TrackingStats({role,stats,onFilter}:{role:string;stats:CourierTrackingResponse['stats'];onFilter:(filter:{status?:string;deadlineState?:string})=>void}){
  const direction=role==='DIRECTRICE'||role==='DFM_ADJOINTE';
  const cards=direction
    ? [{label:'À examiner',value:stats.pendingReview,filter:{status:'A_EXAMINER'}},{label:'En cours',value:stats.inProcessing,filter:{status:'EN_TRAITEMENT'}},{label:'En retard',value:stats.overdue,filter:{deadlineState:'OVERDUE'}},{label:'À signer',value:stats.pendingSignature,filter:{status:'EN_ATTENTE_SIGNATURE'}},{label:'Terminés',value:stats.completed,filter:{status:'TERMINE'}}]
    : [{label:'Enregistrés',value:stats.registered,filter:{status:'ENREGISTRE'}},{label:'Transmis',value:stats.transmitted,filter:{status:'A_EXAMINER'}},{label:'En traitement',value:stats.inProcessing,filter:{status:'EN_TRAITEMENT'}},{label:'En retard',value:stats.overdue,filter:{deadlineState:'OVERDUE'}},{label:'Terminés',value:stats.completed,filter:{status:'TERMINE'}}];
  return <section className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">{cards.map(card=><button type="button" key={card.label} onClick={()=>onFilter(card.filter)} className="rounded-2xl border border-slate-200 bg-white p-3 text-left transition hover:border-indigo-300 hover:shadow-sm"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{card.label}</p><p className={`mt-1 text-2xl font-black ${card.label==='En retard'&&card.value>0?'text-red-600':'text-slate-900'}`}>{card.value}</p></button>)}</section>;
}
