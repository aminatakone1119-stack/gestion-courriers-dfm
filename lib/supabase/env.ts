/**
 * Lecture centralisée des variables Supabase (jamais hardcoder de secrets).
 */
export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? '';
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? '';

  const isPlaceholder =
    !url ||
    !anonKey ||
    url.includes('your-supabase-project') ||
    anonKey.includes('your-supabase-anon-key');

  return {
    url,
    anonKey,
    serviceRoleKey,
    isConfigured: !isPlaceholder,
    hasServiceRole: Boolean(serviceRoleKey) && !serviceRoleKey.includes('your-supabase-service-role-key'),
  };
}

export function requireSupabaseEnv() {
  const env = getSupabaseEnv();
  if (!env.isConfigured) {
    throw new Error(
      'Supabase non configuré. Renseigner NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY.'
    );
  }
  return env;
}
