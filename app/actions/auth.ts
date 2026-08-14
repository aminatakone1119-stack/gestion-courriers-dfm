'use server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { loadCurrentActor } from '@/lib/auth/current-actor';
import { redirect } from 'next/navigation';
export type AuthActionState = { error?: string; success?: boolean; next?: string };
function safeNextPath(raw: FormDataEntryValue | null): string { const value = String(raw ?? '/').trim() || '/'; return !value.startsWith('/') || value.startsWith('//') ? '/' : value; }
export async function signInWithPassword(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase(); const password = String(formData.get('password') ?? ''); const next = safeNextPath(formData.get('next'));
  if (!email || !password) return { error: 'Veuillez renseigner votre email et votre mot de passe.' };
  const supabase = await createSupabaseServerClient(); if (!supabase) return { error: 'Service d’authentification indisponible. Réessayez plus tard.' };
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.session) return { error: 'Email ou mot de passe incorrect.' };
  const { data: profile } = await supabase.from('profiles').select('id, active').eq('id', data.user.id).maybeSingle();
  if (!profile || profile.active === false) { await supabase.auth.signOut(); return { error: 'Compte non autorisé ou inactif. Contactez l’administrateur.' }; }
  // Le composant client charge d'abord le profil complet, puis navigue. Cela
  // évite de conserver l'utilisateur temporaire du contexte après connexion.
  return { success: true, next };
}
export async function signOut(): Promise<void> { const supabase = await createSupabaseServerClient(); if (supabase) await supabase.auth.signOut(); redirect('/login'); }
export async function loadCurrentProfileAction() { const supabase = await createSupabaseServerClient(); const profile = supabase ? await loadCurrentActor(supabase) : null; return { ok: Boolean(profile), data: profile }; }
