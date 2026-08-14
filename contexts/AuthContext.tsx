'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSupabaseEnv } from '@/lib/supabase/env';
import { DfmStore } from '@/lib/mock-store';
import type { UserPermission, UserProfile } from '@/lib/types';
import type { Session, User } from '@supabase/supabase-js';

type AuthContextValue = {
  loading: boolean;
  authEnabled: boolean;
  sessionUser: User | null;
  profile: UserProfile | null;
  refreshProfile: () => Promise<UserProfile | null>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function loadProfileFromSupabase(userId: string): Promise<UserProfile | null> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return null;

   
  const db = supabase as any;

  const { data: profile, error } = await db
    .from('profiles')
    .select('id, email, full_name, phone, unit_id, active, has_active_signature, signature_path')
    .eq('id', userId)
    .maybeSingle();

  if (error || !profile) return null;

  const [{ data: roleRows }, { data: directRows }, signatureUrl] = await Promise.all([
    db
      .from('user_roles')
      .select('role_id, roles(code)')
      .eq('user_id', userId)
      .limit(1),
    db
      .from('user_permissions')
      .select('permission_code, effect, scope, reason, granted_by')
      .eq('user_id', userId),
    resolveSignatureUrl(profile.signature_path),
  ]);

  const roleCode = roleRows?.[0]?.roles?.code ?? 'SECRETAIRE_COURRIER';

  const directPermissions: UserPermission[] = (directRows ?? []).map(
    (row: {
      permission_code: string;
      effect: UserPermission['effect'];
      scope: UserPermission['scope'];
      reason?: string | null;
      granted_by?: string | null;
    }) => ({
      permissionCode: row.permission_code,
      effect: row.effect,
      scope: row.scope,
      reason: row.reason ?? undefined,
      grantedBy: row.granted_by ?? undefined,
    })
  );

  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.full_name,
    phone: profile.phone ?? undefined,
    unitId: profile.unit_id ?? 'DFM',
    roleCode,
    active: profile.active,
    hasActiveSignature: profile.has_active_signature,
    signatureUrl,
    directPermissions,
  };
}

async function resolveSignatureUrl(path: string | null | undefined): Promise<string | undefined> {
  if (!path) return undefined;
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return undefined;
  const { data } = await supabase.storage.from('signatures').createSignedUrl(path, 60 * 60 * 12);
  return data?.signedUrl;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const authEnabled = getSupabaseEnv().isConfigured;
  const [loading, setLoading] = useState(true);
  const [sessionUser, setSessionUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const refreshProfile = useCallback(async () => {
    setLoading(true);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setSessionUser(null);
      setProfile(null);
      setLoading(false);
      return null;
    }

    const { data } = await supabase.auth.getSession();
    const user = data.session?.user ?? null;
    setSessionUser(user);

    if (!user) {
      setProfile(null);
      setLoading(false);
      return null;
    }

    let loaded = await loadProfileFromSupabase(user.id);
    if (!loaded) {
      const { loadCurrentProfileAction } = await import('@/app/actions/auth');
      const fallback = await loadCurrentProfileAction();
      loaded = fallback.data;
    }
    if (loaded) {
      setProfile(loaded);
      DfmStore.syncAuthProfile(loaded);
      localStorage.setItem(`dfm-profile:${user.id}`, JSON.stringify(loaded));
    } else {
      setProfile(null);
    }
    setLoading(false);
    return loaded;
  }, []);

  useEffect(() => {
    if (!authEnabled) {
      const timer = window.setTimeout(() => setLoading(false), 0);
      return () => window.clearTimeout(timer);
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    let requestVersion = 0;

    const hydrateSession = async (session: Session | null) => {
      const version = ++requestVersion;
      setLoading(true);
      // getUser valide ou rafraîchit le jeton avant les lectures RLS du profil.
      const { data: authData } = await supabase.auth.getUser();
      const user = authData.user ?? session?.user ?? null;
      setSessionUser(user);

      if (user) {
        try {
          const cached = localStorage.getItem(`dfm-profile:${user.id}`);
          if (cached) setProfile(JSON.parse(cached) as UserProfile);
        } catch { /* cache absent ou invalide */ }
      }

      let loaded = user ? await loadProfileFromSupabase(user.id) : null;
      if (user && !loaded) {
        const { loadCurrentProfileAction } = await import('@/app/actions/auth');
        const fallback = await loadCurrentProfileAction();
        loaded = fallback.data;
      }
      if (cancelled || version !== requestVersion) return;

      setProfile(loaded);
      if (loaded && user) {
        DfmStore.syncAuthProfile(loaded);
        localStorage.setItem(`dfm-profile:${user.id}`, JSON.stringify(loaded));
      }
      setLoading(false);
      // La session peut être disponible avant les droits RLS au premier rendu.
      // Un second essai évite d'obliger l'utilisateur à rafraîchir la page.
      if (user && !loaded) {
        window.setTimeout(() => {
          if (!cancelled && version === requestVersion) void hydrateSession(session);
        }, 700);
      }
    };

    // getSession() initialise l'état avant le premier rendu de l'espace privé.
    // L'événement INITIAL_SESSION seul peut arriver après un rendu avec le profil mock.
    void supabase.auth
      .getSession()
      .then(({ data }) => hydrateSession(data.session))
      .catch(() => {
        if (!cancelled) {
          setSessionUser(null);
          setProfile(null);
          setLoading(false);
        }
      });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      // Supabase recommande de sortir du callback avant toute lecture asynchrone.
      window.setTimeout(() => { void hydrateSession(session); }, 0);
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [authEnabled]);

  const signOut = useCallback(async () => {
    DfmStore.logout();
    const supabase = createSupabaseBrowserClient();
    try {
      await supabase?.auth.signOut({ scope: 'local' });
    } finally {
      window.location.replace('/login');
    }
  }, []);

  const value = useMemo(
    () => ({
      loading,
      authEnabled,
      sessionUser,
      profile,
      refreshProfile,
      signOut,
    }),
    [loading, authEnabled, sessionUser, profile, refreshProfile, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth doit être utilisé dans AuthProvider');
  }
  return ctx;
}

export function useCurrentUser(): UserProfile {
  const { profile, loading, authEnabled, sessionUser } = useAuth();
  if (authEnabled && sessionUser && profile) return profile;
  if (authEnabled && sessionUser && !profile) {
    return {
      id: sessionUser.id,
      email: sessionUser.email ?? '',
      fullName: sessionUser.email ?? 'Utilisateur',
      roleCode: 'SECRETAIRE_COURRIER',
      unitId: 'DFM',
      active: true,
      directPermissions: [],
    };
  }
  // Évite un écran bloqué pendant l'hydratation Supabase.
  if (authEnabled) {
    return {
      id: sessionUser?.id ?? '',
      email: sessionUser?.email ?? '',
      fullName: sessionUser?.email ?? 'Utilisateur',
      roleCode: '',
      unitId: '',
      active: false,
      directPermissions: [],
    };
  }
  return DfmStore.getCurrentUser();
}
