import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';
import { deriveCourierTrackingState, type CourierTrackingFilters, type CourierTrackingListItem, type CourierTrackingResponse } from '@/lib/courier-tracking';
import type { Assignment, CourierStatus, DirectionType, PriorityLevel } from '@/lib/types';

type TrackingRow = {
  id: string; internal_number: string; subject: string; sender: string; recipient_external?: string | null;
  direction: DirectionType; status: CourierStatus; priority: PriorityLevel; current_step?: string | null;
  current_unit_id?: string | null; current_unit_label?: string | null; assignment_status?: Assignment['status'] | null;
  reception_date?: string | null; created_at: string; updated_at: string; deadline?: string | null; last_activity_at: string;
};

export class SupabaseCourierTrackingRepository {
  constructor(private readonly client: SupabaseClient<Database>) {}

  async getTracking(filters: CourierTrackingFilters = {}): Promise<CourierTrackingResponse> {
    const page = Math.max(filters.page ?? 1, 1);
    const pageSize = Math.min(Math.max(filters.pageSize ?? 20, 1), 100);
    const { data, error } = await (this.client as any).rpc('get_courier_tracking_page', {
      p_page: page, p_page_size: pageSize, p_search: filters.search?.trim() || null,
      p_direction: filters.direction ?? 'ALL', p_status: filters.status ?? 'ALL',
      p_unit_id: filters.unitId || null, p_priority: filters.priority ?? 'ALL',
      p_deadline_state: filters.deadlineState ?? 'ALL', p_sort: filters.sort ?? 'RECENT',
    });
    if (error) throw error;
    const payload = data as { items?: TrackingRow[]; total?: number; page?: number; pageSize?: number; stats?: CourierTrackingResponse['stats'] } | null;
    const items: CourierTrackingListItem[] = (payload?.items ?? []).map((row) => {
      const state = deriveCourierTrackingState({ direction: row.direction, status: row.status,
        currentStep: row.current_step ?? undefined, assignmentStatus: row.assignment_status ?? undefined,
        currentUnitLabel: row.current_unit_label ?? undefined, deadline: row.deadline ?? undefined,
        lastActivityAt: row.last_activity_at, updatedAt: row.updated_at });
      return { id: row.id, internalNumber: row.internal_number, subject: row.subject, sender: row.sender,
        recipient: row.recipient_external ?? undefined, direction: row.direction, status: row.status,
        priority: row.priority, currentUnitId: row.current_unit_id ?? undefined,
        currentUnitLabel: row.current_unit_label ?? undefined, assignmentStatus: row.assignment_status ?? undefined,
        receivedAt: row.reception_date ?? row.created_at,
        createdAt: row.created_at, deadline: row.deadline ?? undefined, ...state };
    });
    return { items, total: Number(payload?.total ?? 0), page: Number(payload?.page ?? page),
      pageSize: Number(payload?.pageSize ?? pageSize), stats: payload?.stats ?? { active: 0, pendingReview: 0, overdue: 0, pendingSignature: 0, completed: 0, registered: 0, transmitted: 0, inProcessing: 0 } };
  }
}
