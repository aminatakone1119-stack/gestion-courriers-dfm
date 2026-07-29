import { NextResponse } from 'next/server';
import { getSupabaseEnv } from '@/lib/supabase/env';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { resolveDataBackendMode } from '@/infrastructure/repositories/factory';

export const dynamic = 'force-dynamic';

/**
 * Diagnostic Phase 1–2 : configuration Supabase, schéma, session.
 * GET /api/health/supabase
 */
export async function GET() {
  const env = getSupabaseEnv();
  const backend = (() => {
    try {
      return resolveDataBackendMode();
    } catch (e) {
      return `error:${e instanceof Error ? e.message : 'unknown'}`;
    }
  })();

  if (!env.isConfigured) {
    return NextResponse.json(
      {
        ok: false,
        backend,
        configured: false,
        message: 'Variables Supabase manquantes ou placeholder.',
      },
      { status: 503 }
    );
  }

  const admin = createSupabaseAdminClient();
  const server = await createSupabaseServerClient();

  let schemaReady = false;
  let schemaError: string | null = null;
  let unitsCount: number | null = null;

  const probe = admin ?? server;
  if (probe) {
    const { count, error } = await probe
      .from('organizational_units')
      .select('id', { count: 'exact', head: true });

    if (error) {
      schemaError = error.message;
      schemaReady = false;
    } else {
      schemaReady = true;
      unitsCount = count;
    }
  }

  let sessionUser: string | null = null;
  if (server) {
    const { data } = await server.auth.getUser();
    sessionUser = data.user?.email ?? null;
  }

  const ok = env.isConfigured && schemaReady;

  return NextResponse.json(
    {
      ok,
      backend,
      configured: true,
      hasServiceRole: env.hasServiceRole,
      projectHost: (() => {
        try {
          return new URL(env.url).host;
        } catch {
          return null;
        }
      })(),
      schemaReady,
      schemaError,
      unitsCount,
      sessionUser,
      nextSteps: schemaReady
        ? [
            'Créer des utilisateurs dans Supabase Auth',
            'Insérer les lignes profiles + user_roles',
            'Passer NEXT_PUBLIC_DFM_DATA_BACKEND=supabase quand prêt',
          ]
        : [
            'Exécuter supabase/migrations/*.sql puis supabase/seed.sql dans le SQL Editor',
            'Ou: yarn db:apply si DATABASE_URL est défini',
          ],
    },
    { status: ok ? 200 : 503 }
  );
}
