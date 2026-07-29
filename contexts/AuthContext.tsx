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
import type { User } from '@supabase/supabase-js';
import { signOut as serverSignOut } from '@/app/actions/auth';

type AuthContextValue = {
  loading: boolean;
  authEnabled: boolean;
  sessionUser: User | null;
  profile: UserProfile | null;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function loadProfileFromSupabase(userId: string): Promise<UserProfile | null> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabase as any;

  const { data: profile, error } = await db
    .from('profiles')
    .select('id, email, full_name, phone, unit_id, active, has_active_signature, signature_path')
    .eq('id', userId)
    .maybeSingle();

  if (error || !profile) return null;

  const { data: roleRows } = await db
    .from('user_roles')
    .select('role_id, roles(code)')
    .eq('user_id', userId)
    .limit(1);

  const roleCode = roleRows?.[0]?.roles?.code ?? 'SECRETAIRE_COURRIER';

  const { data: directRows } = await db
    .from('user_permissions')
    .select('permission_code, effect, scope, reason, granted_by')
    .eq('user_id', userId);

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
    signatureUrl: await resolveSignatureUrl(profile.signature_path),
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
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setSessionUser(null);
      setProfile(null);
      setLoading(false);
      return;
    }

    const { data } = await supabase.auth.getUser();
    const user = data.user;
    setSessionUser(user);

    if (!user) {
      setProfile(null);
      setLoading(false);
      return;
    }

    const loaded = await loadProfileFromSupabase(user.id);
    if (loaded) {
      setProfile(loaded);
      DfmStore.syncAuthProfile(loaded);
    } else {
      setProfile(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!authEnabled) {
      setLoading(false);
      return;
    }

    void refreshProfile();

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      void refreshProfile();
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, [authEnabled, refreshProfile]);

  const signOut = useCallback(async () => {
    DfmStore.logout();
    await serverSignOut();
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
  if (authEnabled && sessionUser && !profile && !loading) {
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
  return DfmStore.getCurrentUser();
}
