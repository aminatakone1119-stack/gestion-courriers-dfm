'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Filter, Loader2, Search } from 'lucide-react';
import { useCurrentUser } from '@/contexts/AuthContext';
import { getCourierTracking } from '@/lib/courier-tracking-client';
import type { CourierTrackingFilters, CourierTrackingResponse } from '@/lib/courier-tracking';
import type { OrganizationalUnit } from '@/lib/types';
import { listOrganizationalUnits } from '@/lib/org-client';
import { TrackingStats } from '@/components/tracking/TrackingStats';
import { TrackingFilters } from '@/components/tracking/TrackingFilters';
import { TrackingTable } from '@/components/tracking/TrackingTable';
import { TrackingPagination } from '@/components/tracking/TrackingPagination';

const EMPTY:CourierTrackingResponse={items:[],total:0,page:1,pageSize:20,stats:{active:0,pendingReview:0,overdue:0,pendingSignature:0,completed:0,registered:0,transmitted:0,inProcessing:0}};

function TrackingContent(){
  const user=useCurrentUser();const params=useSearchParams();const router=useRouter();const pathname=usePathname();
  const [search,setSearch]=useState(params.get('search')??'');const [filters,setFilters]=useState<CourierTrackingFilters>(()=>({page:Number(params.get('page'))||1,pageSize:20,direction:(params.get('direction') as CourierTrackingFilters['direction'])||'ALL',status:(params.get('status') as CourierTrackingFilters['status'])||'ALL',unitId:params.get('unit')||undefined,priority:(params.get('priority') as CourierTrackingFilters['priority'])||'ALL',deadlineState:(params.get('deadline') as CourierTrackingFilters['deadlineState'])||'ALL',sort:(params.get('sort') as CourierTrackingFilters['sort'])||'RECENT'}));
  const [data,setData]=useState(EMPTY);const [units,setUnits]=useState<OrganizationalUnit[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState('');const [showFilters,setShowFilters]=useState(false);const request=useRef(0);
  useEffect(()=>{void listOrganizationalUnits().then(setUnits).catch(()=>setUnits([]))},[]);
  useEffect(()=>{const timer=window.setTimeout(()=>{const id=++request.current;setLoading(true);setError('');void getCourierTracking({...filters,search:search.trim()||undefined}).then(result=>{if(id===request.current)setData(result)}).catch(cause=>{if(id===request.current)setError(cause instanceof Error?cause.message:'Chargement impossible.')}).finally(()=>{if(id===request.current)setLoading(false)});},300);return()=>window.clearTimeout(timer)},[filters,search]);
  useEffect(()=>{const next=new URLSearchParams();if(search.trim())next.set('search',search.trim());if((filters.direction??'ALL')!=='ALL')next.set('direction',String(filters.direction));if((filters.status??'ALL')!=='ALL')next.set('status',String(filters.status));if(filters.unitId)next.set('unit',filters.unitId);if((filters.priority??'ALL')!=='ALL')next.set('priority',String(filters.priority));if((filters.deadlineState??'ALL')!=='ALL')next.set('deadline',String(filters.deadlineState));if((filters.sort??'RECENT')!=='RECENT')next.set('sort',String(filters.sort));if((filters.page??1)>1)next.set('page',String(filters.page));router.replace(next.size?`${pathname}?${next}`:pathname,{scroll:false})},[filters,pathname,router,search]);
  const patch=(value:Partial<CourierTrackingFilters>)=>setFilters(current=>({...current,...value}));
  const reset=()=>{setSearch('');setFilters({page:1,pageSize:20,direction:'ALL',status:'ALL',priority:'ALL',deadlineState:'ALL',sort:'RECENT'})};
  const quick=(value:{status?:string;deadlineState?:string})=>patch({status:(value.status as CourierTrackingFilters['status'])??'ALL',deadlineState:(value.deadlineState as CourierTrackingFilters['deadlineState'])??'ALL',page:1});
  const reviewLabel=user.roleCode==='SECRETAIRE_COURRIER'?'Transmis à la Directrice':'À examiner';
  return <div className="mx-auto max-w-7xl space-y-4 pb-10">
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><h1 className="text-xl font-bold text-slate-900">Suivi des courriers</h1><p className="mt-1 text-xs text-slate-500">Suivez l’avancement, les affectations et le parcours des dossiers.</p></div><div className="flex w-full gap-2 sm:max-w-xl"><div className="relative flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400"/><input value={search} onChange={e=>{setSearch(e.target.value);patch({page:1})}} placeholder="N°, objet, expéditeur, destinataire…" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-xs outline-none focus:border-indigo-400"/></div><button type="button" onClick={()=>setShowFilters(value=>!value)} className="inline-flex items-center gap-2 rounded-xl border bg-white px-3 text-xs font-bold"><Filter className="h-4 w-4"/>Filtres</button></div></header>
    <TrackingStats role={user.roleCode} stats={data.stats} onFilter={quick}/>
    <div className="flex flex-wrap gap-2">{[{label:'Tous',patch:{status:'ALL',deadlineState:'ALL'}},{label:reviewLabel,patch:{status:'A_EXAMINER'}},{label:'En cours',patch:{status:'EN_TRAITEMENT'}},{label:'En retard',patch:{deadlineState:'OVERDUE'}},{label:'À signer',patch:{status:'EN_ATTENTE_SIGNATURE'}},{label:'Terminés',patch:{status:'TERMINE'}}].filter(item=>!(item.label==='À signer'&&user.roleCode==='SECRETAIRE_COURRIER')).map(item=><button key={item.label} onClick={()=>quick(item.patch)} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:border-indigo-300 hover:text-indigo-700">{item.label}</button>)}</div>
    {showFilters&&<TrackingFilters filters={filters} units={units} role={user.roleCode} onChange={patch} onReset={reset}/>}
    {error&&<div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</div>}
    {loading&&data.items.length===0?<div className="flex min-h-48 items-center justify-center gap-2 text-xs text-slate-500"><Loader2 className="h-4 w-4 animate-spin"/>Chargement du suivi…</div>:data.items.length===0?<div className="rounded-2xl border bg-white p-8 text-center text-xs text-slate-500">Aucun courrier ne correspond aux critères.</div>:<TrackingTable items={data.items} role={user.roleCode}/>}
    {loading&&data.items.length>0&&<p className="text-center text-[10px] text-slate-400">Actualisation…</p>}
    <TrackingPagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={page=>patch({page})}/>
  </div>;
}

export default function SuiviCourriersPage(){return <Suspense fallback={<div className="flex min-h-64 items-center justify-center text-xs text-slate-500">Chargement du suivi…</div>}><TrackingContent/></Suspense>}
