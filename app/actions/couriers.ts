'use server';

import { createCourierRepository } from '@/infrastructure/repositories/factory';
import { loadCurrentActor } from '@/lib/auth/current-actor';
import { assertCan, can, ForbiddenError } from '@/lib/authorization/can';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { validateFileUpload } from '@/lib/validators';
import type { Courier, PriorityLevel, UserProfile } from '@/lib/types';
import type { SupabaseCourierRepository } from '@/infrastructure/repositories/supabase-courier-repository';

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

type ActorContext =
  | {
      ok: true;
      supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>;
      actor: UserProfile;
    }
  | { ok: false; error: string };

async function requireSupabaseActor(): Promise<ActorContext> {
  if (!isSupabaseDataMode()) {
    return { ok: false, error: 'Backend données non configuré en mode Supabase.' };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: 'Service indisponible.' };
  }
  const actor = await loadCurrentActor(supabase);
  if (!actor) {
    return { ok: false, error: 'Session expirée. Veuillez vous reconnecter.' };
  }
  return { ok: true, supabase, actor };
}

export async function listIncomingCouriersAction(): Promise<ActionResult<Courier[]>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  try {
    assertCan(ctx.actor, 'courrier.entrant.lire');
    const repo = createCourierRepository(ctx.supabase) as SupabaseCourierRepository;
    const data = await repo.listIncomingCouriers();
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function getCourierByIdAction(id: string): Promise<ActionResult<Courier | null>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  try {
    if (
      !can(ctx.actor, 'courrier.entrant.lire') &&
      !can(ctx.actor, 'courrier.sortant.lire') &&
      !can(ctx.actor, 'courrier.examiner')
    ) {
      assertCan(ctx.actor, 'courrier.entrant.lire');
    }
    const repo = createCourierRepository(ctx.supabase);
    const data = await repo.getCourierById(id);
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function listCourierTypesAction(): Promise<ActionResult<string[]>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  try {
    const repo = createCourierRepository(ctx.supabase) as SupabaseCourierRepository;
    const data = await repo.listCourierTypeNames();
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function peekNextInternalNumberAction(): Promise<ActionResult<string>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  try {
    assertCan(ctx.actor, 'courrier.entrant.creer');
    const repo = createCourierRepository(ctx.supabase) as SupabaseCourierRepository;
    const data = await repo.peekNextInternalNumber();
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function findDuplicateCourierAction(input: {
  sender: string;
  externalReference?: string;
  subject?: string;
}): Promise<ActionResult<Courier | null>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  try {
    const repo = createCourierRepository(ctx.supabase) as SupabaseCourierRepository;
    const data = await repo.findPotentialDuplicate(
      input.sender,
      input.externalReference,
      input.subject
    );
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function registerIncomingCourierAction(
  formData: FormData
): Promise<ActionResult<Courier>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  try {
    assertCan(ctx.actor, 'courrier.entrant.creer');

    const sender = String(formData.get('sender') ?? '').trim();
    const subject = String(formData.get('subject') ?? '').trim();
    const externalReference = String(formData.get('externalReference') ?? '').trim();
    const receptionDate = String(formData.get('receptionDate') ?? '').trim();
    const documentDate = String(formData.get('documentDate') ?? '').trim();
    const courierType = String(formData.get('courierType') ?? '').trim();
    const priority = String(formData.get('priority') ?? 'NORMALE') as PriorityLevel;
    const confidentiality = String(formData.get('confidentiality') ?? 'PUBLIC') as
      | 'PUBLIC'
      | 'RESTREINT'
      | 'CONFIDENTIEL';
    const confirmedDuplicate = String(formData.get('confirmedDuplicate') ?? '') === '1';

    if (!sender || !subject || !receptionDate || !documentDate || !courierType) {
      return { ok: false, error: 'Champs obligatoires manquants.' };
    }

    const repo = createCourierRepository(ctx.supabase) as SupabaseCourierRepository;
    const duplicate = await repo.findPotentialDuplicate(sender, externalReference, subject);
    if (duplicate && !confirmedDuplicate) {
      return {
        ok: false,
        error: `Doublon potentiel détecté (${duplicate.internalNumber}). Confirmez pour poursuivre.`,
      };
    }

    const file = formData.get('file');

    const created = await repo.registerIncoming(ctx.actor, {
      sender,
      externalReference: externalReference || undefined,
      receptionDate,
      documentDate,
      subject,
      courierType,
      priority,
      confidentiality,
    });

    if (file instanceof File && file.size > 0) {
      const validation = validateFileUpload(file);
      if (!validation.isValid) {
        return { ok: false, error: validation.message ?? 'Fichier invalide.' };
      }

      const safeName = file.name.replace(/[^\w.\-()\s]/g, '_');
      const storagePath = `${ctx.actor.id}/${created.id}/${Date.now()}_${safeName}`;
      const buffer = Buffer.from(await file.arrayBuffer());

      const { error: uploadError } = await ctx.supabase.storage
        .from('incoming-documents')
        .upload(storagePath, buffer, {
          contentType: file.type || 'application/octet-stream',
          upsert: false,
        });

      if (uploadError) {
        return {
          ok: false,
          error: `Courrier enregistré (${created.internalNumber}) mais échec upload: ${uploadError.message}`,
        };
      }

      const withDoc = await repo.attachDocument(ctx.actor, created.id, {
        title: file.name,
        category: 'ORIGINAL',
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || 'application/octet-stream',
        storagePath,
      });
      return { ok: true, data: withDoc };
    }

    const fallbackName = String(formData.get('fileName') ?? '').trim();
    if (fallbackName) {
      const withDoc = await repo.attachDocument(ctx.actor, created.id, {
        title: fallbackName,
        category: 'ORIGINAL',
        fileName: fallbackName,
        fileSize: 0,
        mimeType: 'application/pdf',
        storagePath: `pending/${created.id}/${fallbackName}`,
      });
      return { ok: true, data: withDoc };
    }

    return { ok: true, data: created };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function submitCourierToReviewAction(
  courierId: string
): Promise<ActionResult<Courier>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  try {
    const repo = createCourierRepository(ctx.supabase);
    const data = await repo.submitToReview(ctx.actor, courierId);
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function listCouriersToReviewAction(): Promise<ActionResult<Courier[]>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  try {
    assertCan(ctx.actor, 'courrier.examiner');
    const repo = createCourierRepository(ctx.supabase) as SupabaseCourierRepository;
    const all = await repo.listIncomingCouriers();
    return { ok: true, data: all.filter((c) => c.status === 'A_EXAMINER') };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function listOutgoingCouriersAction(): Promise<ActionResult<Courier[]>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'courrier.sortant.lire');
    const repo = createCourierRepository(ctx.supabase);
    const data = await repo.listOutgoingCouriers();
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function registerOutgoingCourierAction(input: {
  recipientExternal: string;
  subject: string;
  linkedCourierId?: string;
  fileName?: string;
}): Promise<ActionResult<Courier>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    const repo = createCourierRepository(ctx.supabase);
    const data = await repo.registerOutgoing(ctx.actor, input);
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function updateOutgoingCourierAction(
  courierId: string,
  input: {
    recipientExternal?: string;
    subject?: string;
    linkedCourierId?: string | null;
  }
): Promise<ActionResult<Courier>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    const repo = createCourierRepository(ctx.supabase);
    const data = await repo.updateOutgoing(ctx.actor, courierId, input);
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function dispatchOutgoingCourierAction(
  courierId: string
): Promise<ActionResult<Courier>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    const repo = createCourierRepository(ctx.supabase);
    const data = await repo.dispatchOutgoing(ctx.actor, courierId);
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

function toErrorMessage(e: unknown): string {
  if (e instanceof ForbiddenError) return e.message;
  if (e instanceof Error) return e.message;
  return 'Une erreur inattendue est survenue.';
}
