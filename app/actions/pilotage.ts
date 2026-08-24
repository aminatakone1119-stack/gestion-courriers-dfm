'use server';

import { createCourierRepository } from '@/infrastructure/repositories/factory';
import { loadCurrentActor } from '@/lib/auth/current-actor';
import { assertCan, can, ForbiddenError } from '@/lib/authorization/can';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Courier, CourierStatus, PriorityLevel } from '@/lib/types';

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export type CourierSearchFilters = {
  q?: string;
  direction?: 'ENTRANT' | 'SORTANT' | 'ALL';
  status?: CourierStatus | 'ALL';
  priority?: PriorityLevel | 'ALL';
  dateFrom?: string;
  dateTo?: string;
  overdueOnly?: boolean;
  archivedOnly?: boolean;
  linkedOnly?: boolean;
};

async function requireCtx() {
  if (!isSupabaseDataMode()) return { ok: false as const, error: 'Backend Supabase requis.' };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false as const, error: 'Service indisponible.' };
  const actor = await loadCurrentActor(supabase);
  if (!actor) return { ok: false as const, error: 'Session expirée.' };
  return { ok: true as const, supabase, actor };
}

function err(e: unknown): string {
  if (e instanceof ForbiddenError) return e.message;
  if (e instanceof Error) return e.message;
  return 'Erreur inattendue.';
}

function matchesFilters(c: Courier, f: CourierSearchFilters): boolean {
  if (f.direction && f.direction !== 'ALL' && c.direction !== f.direction) return false;
  if (f.status && f.status !== 'ALL' && c.status !== f.status) return false;
  if (f.priority && f.priority !== 'ALL' && c.priority !== f.priority) return false;
  if (f.linkedOnly && !c.linkedCourierId) return false;
  if (f.archivedOnly) {
    if (c.status !== 'ARCHIVE' && c.status !== 'TERMINE' && c.status !== 'REJETE') return false;
  }
  if (f.dateFrom && c.receptionDate && c.receptionDate < f.dateFrom) return false;
  if (f.dateTo && c.receptionDate && c.receptionDate > f.dateTo) return false;
  if (f.overdueOnly) {
    if (!c.deadline) return false;
    if (c.status === 'TERMINE' || c.status === 'ARCHIVE' || c.status === 'REJETE') return false;
    if (c.deadline >= new Date().toISOString().slice(0, 10)) return false;
  }
  if (f.q?.trim()) {
    const q = f.q.trim().toLowerCase();
    const hay = [
      c.internalNumber,
      c.sender,
      c.recipientExternal ?? '',
      c.subject,
      c.externalReference ?? '',
      c.courierType,
      c.currentStep,
    ]
      .join(' ')
      .toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

function isCourierInActorQueue(c: Courier, actor: Awaited<ReturnType<typeof loadCurrentActor>>): boolean {
  if (!actor) return false;

  const hasOwnActiveAssignment = c.assignments.some((assignment) =>
    !['TERMINEE', 'REJETEE_ERREUR'].includes(assignment.status) && (
      assignment.assignedUserId === actor.id ||
      assignment.unitId === actor.unitId ||
      (actor.roleCode === 'SECRETAIRE_COURRIER' && assignment.unitId === 'SECRETARIAT_PARTICULIER')
    )
  );
  if (hasOwnActiveAssignment) return true;

  if (c.registeredBy === actor.id && ['ENREGISTRE', 'REJETE'].includes(c.status)) return true;
  if (c.status === 'A_EXAMINER' && can(actor, 'courrier.examiner')) return true;
  if (c.direction === 'SORTANT' && c.status === 'EN_ATTENTE_SIGNATURE' && can(actor, 'signature.appliquer')) return true;
  return false;
}

export async function searchCouriersAction(
  filters: CourierSearchFilters
): Promise<ActionResult<Courier[]>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    if (!can(ctx.actor, 'courrier.entrant.lire') && !can(ctx.actor, 'courrier.sortant.lire')) {
      assertCan(ctx.actor, 'courrier.entrant.lire');
    }
    const repo = createCourierRepository(ctx.supabase);
    const [incoming, outgoing] = await Promise.all([
      can(ctx.actor, 'courrier.entrant.lire') ? repo.listCouriers() : Promise.resolve([] as Courier[]),
      can(ctx.actor, 'courrier.sortant.lire') ? repo.listOutgoingCouriers() : Promise.resolve([] as Courier[]),
    ]);
    const all = [...incoming, ...outgoing].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const visible = filters.overdueOnly
      ? all.filter((courier) => isCourierInActorQueue(courier, ctx.actor))
      : all;
    return { ok: true, data: visible.filter((c) => matchesFilters(c, filters)) };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function getPilotageStatsAction(): Promise<
  ActionResult<{
    totalEntrants: number;
    totalSortants: number;
    pendingReview: number;
    inProcessing: number;
    completed: number;
    rejected: number;
    urgentOpen: number;
    overdue: number;
    archived: number;
  }>
> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    const repo = createCourierRepository(ctx.supabase);
    const [incoming, outgoing] = await Promise.all([
      repo.listCouriers().catch(() => [] as Courier[]),
      repo.listOutgoingCouriers().catch(() => [] as Courier[]),
    ]);
    const today = new Date().toISOString().slice(0, 10);
    const open = (c: Courier) =>
      c.status !== 'TERMINE' && c.status !== 'ARCHIVE' && c.status !== 'REJETE';

    return {
      ok: true,
      data: {
        totalEntrants: incoming.length,
        totalSortants: outgoing.length,
        pendingReview: incoming.filter((c) => c.status === 'A_EXAMINER').length,
        inProcessing: incoming.filter(
          (c) => c.status === 'IMPUTE' || c.status === 'EN_TRAITEMENT'
        ).length,
        completed: [...incoming, ...outgoing].filter((c) => c.status === 'TERMINE').length,
        rejected: incoming.filter((c) => c.status === 'REJETE').length,
        urgentOpen: incoming.filter(
          (c) => open(c) && (c.priority === 'URGENTE' || c.priority === 'TRES_URGENTE')
        ).length,
        overdue: incoming.filter((c) => open(c) && c.deadline && c.deadline < today).length,
        archived: [...incoming, ...outgoing].filter(
          (c) => c.status === 'ARCHIVE' || Boolean(c.closedAt)
        ).length,
      },
    };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export type DbNotification = {
  id: string;
  title: string;
  message: string;
  tone: string;
  href?: string;
  read: boolean;
  createdAt: string;
};

export async function listMyNotificationsAction(): Promise<ActionResult<DbNotification[]>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
     
    const { data, error } = await (ctx.supabase as any)
      .from('app_notifications')
      .select('*')
      .eq('user_id', ctx.actor.id)
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    return {
      ok: true,
      data: (data ?? []).map((r: Record<string, unknown>) => ({
        id: String(r.id),
        title: String(r.title),
        message: String(r.message),
        tone: String(r.tone ?? 'info'),
        href: r.href ? String(r.href) : undefined,
        read: Boolean(r.read_at),
        createdAt: String(r.created_at),
      })),
    };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function createMyNotificationAction(input: {
  title: string;
  message: string;
  tone?: string;
  href?: string;
}): Promise<ActionResult<DbNotification>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
     
    const { data, error } = await (ctx.supabase as any)
      .from('app_notifications')
      .insert({
        user_id: ctx.actor.id,
        title: input.title,
        message: input.message,
        tone: input.tone ?? 'info',
        href: input.href ?? null,
      })
      .select('*')
      .single();
    if (error) throw error;
    return {
      ok: true,
      data: {
        id: String(data.id),
        title: String(data.title),
        message: String(data.message),
        tone: String(data.tone),
        href: data.href ? String(data.href) : undefined,
        read: false,
        createdAt: String(data.created_at),
      },
    };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function markNotificationReadAction(id: string): Promise<ActionResult<true>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
     
    const { error } = await (ctx.supabase as any)
      .from('app_notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('id', id)
      .eq('user_id', ctx.actor.id);
    if (error) throw error;
    return { ok: true, data: true };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function markAllNotificationsReadAction(): Promise<ActionResult<true>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
     
    const { error } = await (ctx.supabase as any)
      .from('app_notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', ctx.actor.id)
      .is('read_at', null);
    if (error) throw error;
    return { ok: true, data: true };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function archiveCourierAction(courierId: string): Promise<ActionResult<true>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'courrier.classer_directement');
     
    const { error } = await (ctx.supabase as any)
      .from('couriers')
      .update({
        status: 'ARCHIVE',
        archived_at: new Date().toISOString(),
        current_step: 'Archivé',
      })
      .eq('id', courierId);
    if (error) throw error;
    return { ok: true, data: true };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}
