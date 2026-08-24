'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, CalendarClock, CheckCircle2, ClipboardList, FileCheck, FilePlus, FolderKanban, Inbox, Search, Send, Settings, ShieldCheck, Users } from 'lucide-react';
import { DfmStore } from '@/lib/mock-store';
import { listIncomingCouriers, listOutgoingCouriers } from '@/lib/courier-client';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { roleLabel } from '@/lib/role-labels';
import { useCurrentUser } from '@/contexts/AuthContext';
import { useNotifications } from '@/contexts/NotificationContext';
import type { Courier } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PriorityBadge } from '@/components/ui/PriorityBadge';
import { CardSkeleton } from '@/components/ui/Skeleton';

const CLOSED = new Set(['TERMINE','ARCHIVE','REJETE']);
const ACTIVE_ASSIGNMENTS = new Set(['ASSIGNEE','RECUE','EN_COURS']);
const day = 86_400_000;
type Metric={label:string;value:number|string;href:string;tone:string;detail?:string};
type Action={label:string;description:string;href:string;icon:typeof Search;show:boolean};

function differenceInDays(date:string,today:Date){return Math.ceil((new Date(`${date}T23:59:59`).getTime()-today.getTime())/day)}
function dueLabel(date:string,today:Date){const n=differenceInDays(date,today);return n<0?`Retard de ${Math.abs(n)} jour${Math.abs(n)>1?'s':''}`:n===0?'Échéance aujourd’hui':n===1?'Échéance demain':`Dans ${n} jours`}

export default function DashboardPage(){
  const user=useCurrentUser();
  const {notifications}=useNotifications();
  const [couriers,setCouriers]=useState<Courier[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState<string|null>(null);
  const [period,setPeriod]=useState<7|30>(7);
  useEffect(()=>{const refresh=()=>{setLoading(true);if(!isSupabaseDataMode()){setCouriers(DfmStore.getCouriers());setError(null);setLoading(false);return;}void Promise.allSettled([listIncomingCouriers(),listOutgoingCouriers()]).then(([a,b])=>{const incoming=a.status==='fulfilled'?a.value:[];const outgoing=b.status==='fulfilled'?b.value:[];setCouriers([...incoming,...outgoing]);setError(a.status==='rejected'?'Les courriers entrants ne sont pas accessibles avec ce profil.':null);}).finally(()=>setLoading(false));};refresh();window.addEventListener('dfm:data-changed',refresh);return()=>window.removeEventListener('dfm:data-changed',refresh)},[]);

  const today=useMemo(()=>new Date(),[]); const todayKey=today.toISOString().slice(0,10);
  const incoming=useMemo(()=>couriers.filter(c=>c.direction==='ENTRANT'),[couriers]);
  const outgoing=useMemo(()=>couriers.filter(c=>c.direction==='SORTANT'),[couriers]);
  const open=useMemo(()=>couriers.filter(c=>!CLOSED.has(c.status)),[couriers]);
  const toReview=useMemo(()=>incoming.filter(c=>c.status==='A_EXAMINER'),[incoming]);
  const toSign=useMemo(()=>outgoing.filter(c=>c.status==='EN_ATTENTE_SIGNATURE'),[outgoing]);
  const inProcessing=useMemo(()=>incoming.filter(c=>c.status==='IMPUTE'||c.status==='EN_TRAITEMENT'||c.assignments.some(a=>ACTIVE_ASSIGNMENTS.has(a.status))),[incoming]);
  const late=useMemo(()=>open.filter(c=>c.deadline&&c.deadline<todayKey),[open,todayKey]);
  const upcoming=useMemo(()=>open.filter(c=>c.deadline&&differenceInDays(c.deadline,today)>=0&&differenceInDays(c.deadline,today)<=7).sort((a,b)=>(a.deadline||'').localeCompare(b.deadline||'')).slice(0,5),[open,today]);
  const urgent=useMemo(()=>open.filter(c=>c.priority==='URGENTE'||c.priority==='TRES_URGENTE'),[open]);
  const completed=couriers.filter(c=>CLOSED.has(c.status));
  const completionRate=couriers.length?Math.round(completed.length/couriers.length*100):0;
  const month=todayKey.slice(0,7);const closedThisMonth=completed.filter(c=>(c.closedAt||'').startsWith(month)).length;
  const role=user.roleCode;const leadership=role==='DIRECTRICE'||role==='DFM_ADJOINTE';const directrice=role==='DIRECTRICE';const operations=role==='CHEF_UNITE'||role==='AGENT_TRAITEMENT';const admin=role==='SUPER_ADMIN'||role==='ADMIN_SECURITE';
  const myCouriers=incoming.filter(c=>c.assignments.some(a=>a.unitId===user.unitId||a.assignedUserId===user.id));
  const myOpen=myCouriers.filter(c=>c.assignments.some(a=>(a.unitId===user.unitId||a.assignedUserId===user.id)&&ACTIVE_ASSIGNMENTS.has(a.status)));
  const roleLate=operations?late.filter(c=>myCouriers.includes(c)):late;

  const metrics:Metric[]=leadership?[
    {label:'Entrants',value:incoming.length,href:'/courriers-entrants',tone:'sky',detail:'Courriers reçus'},
    {label:'Sortants',value:outgoing.length,href:'/courriers-sortants',tone:'indigo',detail:'Courriers préparés'},
    {label:'Dossiers ouverts',value:open.length,href:'/suivi-courriers',tone:'amber'},
    {label:'À examiner',value:toReview.length,href:'/a-examiner',tone:'violet'},
    {label:'À signer',value:toSign.length,href:'/a-signer',tone:'indigo'},
    {label:'En retard',value:late.length,href:'/echeances',tone:'rose'},
    {label:'En traitement',value:inProcessing.length,href:'/suivi-courriers',tone:'sky'},
    {label:'Clôturés ce mois',value:closedThisMonth,href:'/archives',tone:'emerald'},
    {label:'Taux de clôture',value:`${completionRate}%`,href:'/archives',tone:'emerald'},
  ]:operations?[
    {label:'Mes affectations',value:myCouriers.length,href:'/affectations',tone:'sky'}, {label:'À prendre en charge',value:myOpen.length,href:'/affectations',tone:'violet'},
    {label:'Mes retards',value:roleLate.length,href:'/echeances',tone:'rose'}, {label:'Urgentes',value:urgent.filter(c=>myCouriers.includes(c)).length,href:'/echeances',tone:'amber'},
    {label:'Terminées',value:myCouriers.filter(c=>CLOSED.has(c.status)).length,href:'/archives',tone:'emerald'},
  ]:admin?[
    {label:'Utilisateurs',value:DfmStore.getUsers().length,href:'/administration',tone:'sky'}, {label:'Dossiers ouverts',value:open.length,href:'/suivi-courriers',tone:'amber'},
    {label:'Retards',value:late.length,href:'/echeances',tone:'rose'}, {label:'Archivés',value:completed.length,href:'/archives',tone:'emerald'},
  ]:[
    {label:'Entrants',value:incoming.length,href:'/courriers-entrants',tone:'sky'}, {label:'Sortants',value:outgoing.length,href:'/courriers-sortants',tone:'indigo'},
    {label:'À transmettre',value:incoming.filter(c=>c.status==='ENREGISTRE').length,href:'/courriers-entrants',tone:'violet'}, {label:'Retards',value:late.length,href:'/echeances',tone:'rose'},
  ];

  const attention=(leadership?[...late,...toReview,...toSign,...urgent]:operations?[...roleLate,...myOpen]:open).filter((c,i,a)=>a.findIndex(x=>x.id===c.id)===i).sort((a,b)=>{const pa=a.priority==='TRES_URGENTE'?0:a.priority==='URGENTE'?1:2;const pb=b.priority==='TRES_URGENTE'?0:b.priority==='URGENTE'?1:2;return pa-pb||(a.deadline||'9999').localeCompare(b.deadline||'9999')}).slice(0,5);
  const hrefFor=(c:Courier)=>c.status==='A_EXAMINER'?`/a-examiner/${c.id}`:c.status==='EN_ATTENTE_SIGNATURE'?`/a-signer/${c.id}`:operations?`/affectations?courrier=${c.id}`:c.direction==='SORTANT'?`/courriers-sortants/${c.id}`:'/suivi-courriers';
  const actions:Action[]=[
    {label:'Examiner les courriers',description:'Décider, imputer ou demander une correction.',href:'/a-examiner',icon:FileCheck,show:leadership},
    {label:'Voir les signatures',description:'Consulter les courriers en attente de signature.',href:'/a-signer',icon:ShieldCheck,show:directrice},
    {label:operations?'Traiter mes affectations':'Suivre les affectations',description:'Accéder aux dossiers attribués et à leur avancement.',href:operations?'/affectations':'/suivi-courriers',icon:ClipboardList,show:operations||leadership},
    {label:'Voir les retards',description:'Ouvrir les échéances dépassées.',href:'/echeances',icon:AlertTriangle,show:!admin||role==='SUPER_ADMIN'},
    {label:'Rechercher un dossier',description:'Recherche par numéro, expéditeur ou objet.',href:'/recherche',icon:Search,show:!admin&&!leadership},
    {label:'Enregistrer un entrant',description:'Créer un courrier reçu.',href:'/courriers-entrants/nouveau',icon:FilePlus,show:DfmStore.hasPermission(user,'courrier.entrant.creer')},
    {label:'Gérer les utilisateurs',description:'Comptes, rôles et habilitations.',href:'/administration',icon:Users,show:!directrice&&DfmStore.hasPermission(user,'utilisateur.lire')},
    {label:'Configurer l’organisation',description:'Paramètres et circuits.',href:'/configuration',icon:Settings,show:!directrice&&DfmStore.hasPermission(user,'parametre.gerer')},
  ];

  const activity=useMemo(()=>Array.from({length:period},(_,i)=>{const d=new Date(today.getTime()-(period-1-i)*day);const key=d.toISOString().slice(0,10);return{key,label:d.toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit'}),incoming:incoming.filter(c=>c.createdAt.startsWith(key)).length,outgoing:outgoing.filter(c=>c.createdAt.startsWith(key)).length}}),[incoming,outgoing,period,today]);
  const maxActivity=Math.max(1,...activity.flatMap(d=>[d.incoming,d.outgoing]));
  const unitRows=useMemo(()=>{const ids=new Set(incoming.flatMap(c=>c.assignments.map(a=>a.unitId)));return [...ids].map(id=>{const assignments=incoming.flatMap(c=>c.assignments.map(a=>({c,a}))).filter(x=>x.a.unitId===id);return{id,active:assignments.filter(x=>ACTIVE_ASSIGNMENTS.has(x.a.status)).length,late:assignments.filter(x=>x.c.deadline&&x.c.deadline<todayKey&&ACTIVE_ASSIGNMENTS.has(x.a.status)).length,done:assignments.filter(x=>x.a.status==='TERMINEE').length}}).sort((a,b)=>b.active-a.active)},[incoming,todayKey]);
  const distribution=[['À examiner',toReview.length,'bg-violet-500','/a-examiner'],['Imputés',incoming.filter(c=>c.status==='IMPUTE').length,'bg-indigo-500','/suivi-courriers'],['En cours',inProcessing.length,'bg-sky-500','/suivi-courriers'],['Urgents',urgent.length,'bg-amber-500','/echeances'],['En retard',late.length,'bg-rose-500','/echeances'],['Archivés',incoming.filter(c=>c.status==='ARCHIVE').length,'bg-emerald-500','/archives']] as const;
  const importantNotifications=notifications.filter(n=>!n.read&&(n.tone==='error'||n.tone==='warning')).length;

  if(loading)return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><CardSkeleton/><CardSkeleton/><CardSkeleton/></div>;
  return <div className="mx-auto max-w-7xl space-y-4 pb-8 font-sans">
    <section className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-2xs"><div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4"><div className="min-w-0"><p className="dfm-accent-text text-[10px] font-bold uppercase tracking-wider">{roleLabel(role)}</p><h1 className="truncate text-base font-bold text-slate-900 sm:text-lg">Bonjour, {user.fullName}</h1></div><p className="shrink-0 text-[11px] text-slate-500 sm:text-right">{today.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}<span className="mx-1.5 text-slate-300">·</span>{importantNotifications} alerte{importantNotifications!==1?'s':''} importante{importantNotifications!==1?'s':''}</p></div></section>
    {error&&<div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-800">{error}</div>}

    {leadership&&(late.length>0||toReview.length>0||toSign.length>0)&&<section aria-label="Alertes prioritaires" className="grid gap-3 sm:grid-cols-3">{late.length>0&&<AlertCard label={`${late.length} dossier${late.length>1?'s':''} en retard`} href="/echeances" action="Voir les dossiers" tone="red"/>}{toReview.length>0&&<AlertCard label={`${toReview.length} courrier${toReview.length>1?'s':''} à examiner`} href="/a-examiner" action="Examiner maintenant" tone="violet"/>}{toSign.length>0&&<AlertCard label={`${toSign.length} signature${toSign.length>1?'s':''} en attente`} href="/a-signer" action="Voir les signatures" tone="blue"/>}</section>}

    <section><div className="mb-2 flex items-end justify-between"><div><h2 className="text-sm font-bold text-slate-900">Indicateurs essentiels</h2><p className="text-[11px] text-slate-500">Données réelles actualisées automatiquement.</p></div></div><div className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(112px,1fr))]">{metrics.map(m=><MetricCard key={m.label} metric={m}/>)}</div></section>

    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs"><h2 className="text-sm font-bold">Répartition des dossiers</h2><div className="mt-4 space-y-3">{distribution.filter(([,v])=>v>0).map(([label,value,tone,href])=><Link key={label} href={href}><div className="mb-1 flex justify-between text-xs"><span className="font-semibold">{label}</span><b>{value}</b></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${tone}`} style={{width:`${Math.max(6,value/Math.max(1,incoming.length)*100)}%`}}/></div></Link>)}{distribution.every(([,v])=>v===0)&&<p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">Aucune donnée à répartir.</p>}</div></section>

    <section className="grid gap-5 xl:grid-cols-5"><div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs xl:col-span-3"><div className="flex justify-between gap-3"><div><h2 className="text-sm font-bold">Dossiers nécessitant votre attention</h2><p className="text-xs text-slate-500">Les cinq dossiers les plus urgents pour votre rôle.</p></div><Link href={operations?'/affectations':'/suivi-courriers'} className="dfm-accent-text text-xs font-bold">Voir tout</Link></div><div className="mt-3 divide-y divide-slate-100">{attention.map(c=><Link key={c.id} href={hrefFor(c)} className="flex flex-col gap-2 py-3 hover:bg-slate-50 sm:flex-row sm:items-center"><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-slate-800">{c.subject}</p><p className="mt-1 truncate text-[11px] text-slate-500">{c.internalNumber} · {c.sender} · reçu le {c.receptionDate}</p>{c.assignments[0]&&<p className="mt-1 text-[10px] text-slate-400">Unité : {c.assignments[0].unitId}</p>}</div><div className="flex items-center gap-2"><PriorityBadge priority={c.priority}/><StatusBadge status={c.status} size="sm"/>{c.deadline&&<span className={`text-[10px] font-bold ${c.deadline<todayKey?'text-red-600':'text-slate-500'}`}>{dueLabel(c.deadline,today)}</span>}<ArrowRight className="h-4 w-4 text-slate-400"/></div></Link>)}{attention.length===0&&<p className="py-4 text-xs text-slate-500">Aucun dossier ne nécessite votre attention actuellement.</p>}</div></div>
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs xl:col-span-2"><div className="flex items-center gap-2"><CalendarClock className="dfm-accent-text h-4 w-4"/><h2 className="text-sm font-bold">Échéances à venir</h2></div><div className="mt-3 space-y-2">{upcoming.map(c=><Link key={c.id} href={hrefFor(c)} className="block rounded-xl border border-slate-100 p-3 hover:bg-slate-50"><p className="truncate text-xs font-bold">{c.internalNumber}</p><p className="mt-1 truncate text-[11px] text-slate-500">{c.subject}</p><p className="mt-1 text-[10px] font-bold text-amber-700">{dueLabel(c.deadline!,today)}</p></Link>)}{upcoming.length===0&&<p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">Aucune échéance dans les 7 prochains jours.</p>}<Link href="/echeances" className="dfm-accent-text inline-flex items-center text-xs font-bold">Toutes les échéances <ArrowRight className="ml-1 h-3.5 w-3.5"/></Link></div></div></section>

    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs"><div className="flex items-center justify-between"><div><h2 className="text-sm font-bold">Activité des courriers</h2><p className="text-xs text-slate-500">Entrants et sortants enregistrés par jour.</p></div><select value={period} onChange={e=>setPeriod(Number(e.target.value) as 7|30)} className="rounded-xl border bg-white px-3 py-2 text-xs"><option value={7}>7 jours</option><option value={30}>30 jours</option></select></div><div className="mt-5 flex h-44 items-end gap-1 overflow-hidden" aria-label="Graphique de l’activité">{activity.map(d=><div key={d.key} className="group flex h-full min-w-0 flex-1 items-end justify-center gap-px" title={`${d.label} : ${d.incoming} entrant(s), ${d.outgoing} sortant(s)`}><div className="w-1/2 rounded-t bg-sky-500" style={{height:`${Math.max(d.incoming?8:2,d.incoming/maxActivity*100)}%`}}/><div className="dfm-accent-bg w-1/2 rounded-t" style={{height:`${Math.max(d.outgoing?8:2,d.outgoing/maxActivity*100)}%`}}/></div>)}</div><div className="mt-3 flex items-center gap-4 text-[10px] text-slate-500"><span><i className="mr-1 inline-block h-2 w-2 rounded bg-sky-500"/>Entrants</span><span><i className="dfm-accent-bg mr-1 inline-block h-2 w-2 rounded"/>Sortants</span></div></section>

    {leadership&&unitRows.length>0&&<section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs"><h2 className="text-sm font-bold">Suivi objectif des unités</h2><p className="text-xs text-slate-500">Volumes issus des affectations visibles, sans notation des agents.</p><div className="mt-3 overflow-x-auto"><table className="w-full text-left text-xs"><thead className="border-b text-[10px] uppercase text-slate-500"><tr><th className="p-2">Unité</th><th className="p-2">En cours</th><th className="p-2">En retard</th><th className="p-2">Terminés</th></tr></thead><tbody className="divide-y">{unitRows.map(u=><tr key={u.id}><td className="p-2 font-bold">{u.id}</td><td className="p-2">{u.active}</td><td className={`p-2 font-bold ${u.late?'text-red-600':''}`}>{u.late}</td><td className="p-2">{u.done}</td></tr>)}</tbody></table></div></section>}

    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs"><div className="flex items-center gap-2"><ShieldCheck className="dfm-accent-text h-4 w-4"/><h2 className="text-sm font-bold">Actions rapides</h2></div><div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{actions.filter(a=>a.show).map(a=>{const Icon=a.icon;return <Link key={a.label} href={a.href} className="rounded-2xl border border-slate-200 p-3 hover:bg-slate-50"><div className="flex gap-3"><Icon className="dfm-accent-text mt-0.5 h-4 w-4"/><div><p className="text-xs font-bold">{a.label}</p><p className="mt-1 text-[11px] text-slate-500">{a.description}</p></div></div></Link>})}</div></section>
  </div>
}

function MetricCard({metric:m}:{metric:Metric}){const colors=m.tone==='rose'?'bg-rose-50 text-rose-800':m.tone==='amber'?'bg-amber-50 text-amber-800':m.tone==='emerald'?'bg-emerald-50 text-emerald-800':m.tone==='sky'?'bg-sky-50 text-sky-800':'bg-indigo-50 text-indigo-800';return <Link href={m.href} aria-label={`${m.label} : ${m.value}`} className={`group min-w-0 rounded-xl px-3 py-2.5 transition hover:-translate-y-0.5 hover:shadow-md ${colors}`}><div className="flex min-w-0 items-center justify-between gap-2"><div className="min-w-0"><p className="truncate text-[9px] font-bold uppercase tracking-wide opacity-75" title={m.label}>{m.label}</p><p className="mt-0.5 text-xl font-black leading-none">{m.value}</p></div><ArrowRight className="h-3.5 w-3.5 shrink-0 transition group-hover:translate-x-1"/></div>{m.detail&&<p className="mt-1 truncate text-[9px] leading-tight opacity-70" title={m.detail}>{m.detail}</p>}</Link>}
function AlertCard({label,href,action,tone}:{label:string;href:string;action:string;tone:'red'|'violet'|'blue'}){const colors=tone==='red'?'border-red-200 bg-red-50 text-red-800':tone==='blue'?'border-sky-200 bg-sky-50 text-sky-800':'border-violet-200 bg-violet-50 text-violet-800';return <Link href={href} className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${colors}`}><div><p className="text-xs font-extrabold">{label}</p><p className="mt-1 text-[10px] font-semibold opacity-75">{action}</p></div><ArrowRight className="h-4 w-4"/></Link>}
