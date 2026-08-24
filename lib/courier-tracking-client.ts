'use client';

import { getCourierTrackingAction } from '@/app/actions/courier-tracking';
import { DfmStore } from '@/lib/mock-store';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { trackingItemFromCourier, type CourierTrackingFilters, type CourierTrackingResponse } from '@/lib/courier-tracking';

export async function getCourierTracking(filters: CourierTrackingFilters = {}): Promise<CourierTrackingResponse> {
  if (isSupabaseDataMode()) {
    const result = await getCourierTrackingAction(filters);
    if (!result.ok) throw new Error(result.error);
    return result.data;
  }
  const units = new Map(DfmStore.getUnits().map((unit) => [unit.id, unit.name]));
  let items = DfmStore.getCouriers().map((courier) => {
    const assignment = courier.assignments.find((item) => ['ASSIGNEE','RECUE','EN_COURS'].includes(item.status)) ?? courier.assignments[0];
    return trackingItemFromCourier(courier, assignment ? units.get(assignment.unitId) : undefined);
  });
  const q = filters.search?.trim().toLocaleLowerCase('fr-FR');
  if (q) items = items.filter((item) => [item.internalNumber,item.subject,item.sender,item.recipient,item.currentUnitLabel].some((value) => value?.toLocaleLowerCase('fr-FR').includes(q)));
  if (filters.direction && filters.direction !== 'ALL') items = items.filter((item) => item.direction === filters.direction);
  if (filters.status && filters.status !== 'ALL') items = items.filter((item) => item.status === filters.status);
  if (filters.priority && filters.priority !== 'ALL') items = items.filter((item) => item.priority === filters.priority);
  if (filters.unitId) items = items.filter((item) => item.currentUnitId === filters.unitId);
  const total = items.length; const page = Math.max(filters.page ?? 1,1); const pageSize = Math.min(Math.max(filters.pageSize ?? 20,1),100);
  const stats = { active: items.filter(i=>!['TERMINE','ARCHIVE','REJETE'].includes(i.status)).length,
    pendingReview: items.filter(i=>i.status==='A_EXAMINER').length, overdue: items.filter(i=>i.daysLate>0).length,
    pendingSignature: items.filter(i=>i.status==='EN_ATTENTE_SIGNATURE').length,
    completed: items.filter(i=>['TERMINE','ARCHIVE'].includes(i.status)).length,
    registered: items.filter(i=>i.status==='ENREGISTRE').length,
    transmitted: items.filter(i=>['A_EXAMINER','IMPUTE','EN_TRAITEMENT','TRANSMIS_UNITES'].includes(i.status)).length,
    inProcessing: items.filter(i=>['IMPUTE','EN_TRAITEMENT','TRANSMIS_UNITES'].includes(i.status)).length };
  return { items: items.slice((page-1)*pageSize,page*pageSize), total, page, pageSize, stats };
}
