'use client';

import { isSupabaseDataMode } from '@/lib/data-mode';
import { DfmStore } from '@/lib/mock-store';
import { can } from '@/lib/authorization/can';
import { loadPrintableDocumentAction, resetDocumentCustomizationAction, saveDocumentCustomizationAction } from '@/app/actions/document-editor';
import { DEFAULT_DOCUMENT_CONTENT, DEFAULT_DOCUMENT_LAYOUT, type DocumentCustomization, type DocumentLayout, type DocumentTemplateContent, type PrintableDocument } from './types';

const mockTemplate = { id: 'mock-letter-admin-dfm', code: 'LETTRE_ADMIN_DFM', name: 'Lettre administrative DFM', documentType: 'COURRIER_SORTANT', version: 1, content: DEFAULT_DOCUMENT_CONTENT, layout: DEFAULT_DOCUMENT_LAYOUT, isDefault: true, isActive: true, updatedAt: new Date(0).toISOString() };
const key = (id: string) => `dfm_document_customization_${id}`;

export async function loadPrintableDocument(courierId: string): Promise<PrintableDocument> {
  if (isSupabaseDataMode()) { const result = await loadPrintableDocumentAction(courierId); if (!result.ok) throw new Error(result.error); return result.data; }
  if (!can(DfmStore.getCurrentUser(), 'document.imprimer')) throw new Error('Permission refusée.');
  const raw = localStorage.getItem(key(courierId)); const custom = raw ? JSON.parse(raw) as DocumentCustomization : null;
  return { template: mockTemplate, customization: custom, content: { ...mockTemplate.content, ...(custom?.contentOverrides ?? {}) }, layout: { ...mockTemplate.layout, ...(custom?.layoutOverrides ?? {}) } };
}

export async function saveDocumentCustomization(input: { courierId: string; templateId: string; templateVersion: number; contentOverrides: Partial<DocumentTemplateContent>; layoutOverrides: Partial<DocumentLayout> }) {
  if (isSupabaseDataMode()) { const result = await saveDocumentCustomizationAction(input); if (!result.ok) throw new Error(result.error); return result.data; }
  if (!can(DfmStore.getCurrentUser(), 'document.personnaliser')) throw new Error('Permission refusée.');
  const custom: DocumentCustomization = { id: `mock-${input.courierId}`, courierId: input.courierId, templateId: input.templateId, templateVersion: input.templateVersion, contentOverrides: input.contentOverrides, layoutOverrides: input.layoutOverrides, updatedAt: new Date().toISOString() };
  localStorage.setItem(key(input.courierId), JSON.stringify(custom)); return custom;
}

export async function resetDocumentCustomization(courierId: string) {
  if (isSupabaseDataMode()) { const result = await resetDocumentCustomizationAction(courierId); if (!result.ok) throw new Error(result.error); return; }
  localStorage.removeItem(key(courierId));
}
