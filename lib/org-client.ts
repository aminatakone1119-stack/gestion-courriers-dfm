'use client';

import {
  getMySignatureUrlAction,
  getSignatureUrlForUserAction,
  listOrganizationalUnitsAction,
  updateMyProfileAction,
  uploadMySignatureAction,
  getMyPreferencesAction,
  saveMyPreferencesAction,
} from '@/app/actions/org';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { DfmStore } from '@/lib/mock-store';
import type { OrganizationalUnit } from '@/lib/types';
import type { UserPreferences } from '@/contexts/PreferencesContext';

export async function getMyPreferences(): Promise<UserPreferences | null> {
  if (!isSupabaseDataMode()) return null;
  const result = await getMyPreferencesAction();
  if (!result.ok) throw new Error(result.error);
  return result.data as UserPreferences | null;
}

export async function saveMyPreferences(input: UserPreferences): Promise<void> {
  if (!isSupabaseDataMode()) return;
  const result = await saveMyPreferencesAction(input);
  if (!result.ok) throw new Error(result.error);
}

export async function listOrganizationalUnits(): Promise<OrganizationalUnit[]> {
  if (isSupabaseDataMode()) {
    const result = await listOrganizationalUnitsAction();
    if (!result.ok) throw new Error(result.error);
    return result.data;
  }
  return DfmStore.getUnits();
}

export async function updateMyProfile(input: {
  fullName: string;
  phone?: string;
  unitId?: string;
  hasActiveSignature: boolean;
}): Promise<void> {
  if (isSupabaseDataMode()) {
    const result = await updateMyProfileAction(input);
    if (!result.ok) throw new Error(result.error);
    return;
  }
  const user = DfmStore.getCurrentUser();
  DfmStore.updateUserProfile(user.id, {
    fullName: input.fullName,
    phone: input.phone,
    unitId: input.unitId,
    hasActiveSignature: input.hasActiveSignature,
  });
}

export async function uploadMySignature(file: File): Promise<string> {
  if (isSupabaseDataMode()) {
    const fd = new FormData();
    fd.set('file', file);
    const result = await uploadMySignatureAction(fd);
    if (!result.ok) throw new Error(result.error);
    return result.data.signedUrl;
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const url = String(reader.result ?? '');
      const user = DfmStore.getCurrentUser();
      DfmStore.updateUserProfile(user.id, {
        signatureUrl: url,
        hasActiveSignature: true,
      });
      resolve(url);
    };
    reader.onerror = () => reject(new Error('Lecture fichier impossible'));
    reader.readAsDataURL(file);
  });
}

export async function getMySignatureUrl(): Promise<string | null> {
  if (isSupabaseDataMode()) {
    const result = await getMySignatureUrlAction();
    if (!result.ok) throw new Error(result.error);
    return result.data;
  }
  return DfmStore.getCurrentUser().signatureUrl ?? null;
}

export async function getSignatureUrlForUser(userId: string): Promise<string | null> {
  if (!isSupabaseDataMode()) return DfmStore.getUsers().find((user) => user.id === userId)?.signatureUrl ?? null;
  const result = await getSignatureUrlForUserAction(userId);
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
