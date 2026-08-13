/**
 * Types générés manuellement pour le MVP (remplaçables par `supabase gen types`).
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type CourierDirection = 'ENTRANT' | 'SORTANT';
type PriorityLevel = 'NORMALE' | 'URGENTE' | 'TRES_URGENTE';
type ConfidentialityLevel = 'PUBLIC' | 'RESTREINT' | 'CONFIDENTIEL';

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          phone: string | null;
          unit_id: string | null;
          active: boolean;
          has_active_signature: boolean;
          signature_path: string | null;
          last_login_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name: string;
          phone?: string | null;
          unit_id?: string | null;
          active?: boolean;
          has_active_signature?: boolean;
          signature_path?: string | null;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
        Relationships: [];
      };
      organizational_units: {
        Row: {
          id: string;
          code: string;
          name: string;
          type: string;
          parent_id: string | null;
          head_user_id: string | null;
          active: boolean;
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          code: string;
          name: string;
          type: string;
          parent_id?: string | null;
          head_user_id?: string | null;
          active?: boolean;
          display_order?: number;
        };
        Update: Partial<Database['public']['Tables']['organizational_units']['Insert']>;
        Relationships: [];
      };
      couriers: {
        Row: {
          id: string;
          direction: CourierDirection;
          internal_number: string;
          external_reference: string | null;
          reception_date: string | null;
          document_date: string | null;
          sender: string | null;
          recipient_external: string | null;
          subject: string;
          description: string | null;
          courier_type: string;
          priority: PriorityLevel;
          confidentiality: ConfidentialityLevel;
          status: string;
          registered_by: string | null;
          origin_unit_id: string | null;
          current_step: string | null;
          deadline: string | null;
          linked_courier_id: string | null;
          closed_at: string | null;
          archived_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          direction: CourierDirection;
          internal_number: string;
          external_reference?: string | null;
          reception_date?: string | null;
          document_date?: string | null;
          sender?: string | null;
          recipient_external?: string | null;
          subject: string;
          description?: string | null;
          courier_type: string;
          priority?: PriorityLevel;
          confidentiality?: ConfidentialityLevel;
          status?: string;
          registered_by?: string | null;
          origin_unit_id?: string | null;
          current_step?: string | null;
          deadline?: string | null;
          linked_courier_id?: string | null;
          closed_at?: string | null;
          archived_at?: string | null;
          workflow_template_id?: string | null;
          workflow_version?: number | null;
          current_workflow_step_id?: string | null;
        };
        Update: Partial<Database['public']['Tables']['couriers']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'courier_documents_courier_id_fkey';
            columns: ['id'];
            isOneToOne: false;
            referencedRelation: 'courier_documents';
            referencedColumns: ['courier_id'];
          },
        ];
      };
      courier_documents: {
        Row: {
          id: string;
          courier_id: string;
          title: string;
          category: string;
          file_name: string;
          file_size: number;
          mime_type: string;
          storage_path: string;
          version: number;
          signed_by: string | null;
          signed_at: string | null;
          content_hash: string | null;
          uploaded_by: string | null;
          uploaded_at: string;
        };
        Insert: {
          id?: string;
          courier_id: string;
          title: string;
          category: string;
          file_name: string;
          file_size?: number;
          mime_type: string;
          storage_path: string;
          version?: number;
          signed_by?: string | null;
          signed_at?: string | null;
          content_hash?: string | null;
          uploaded_by?: string | null;
          uploaded_at?: string;
        };
        Update: Partial<Database['public']['Tables']['courier_documents']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'courier_documents_courier_id_fkey';
            columns: ['courier_id'];
            isOneToOne: false;
            referencedRelation: 'couriers';
            referencedColumns: ['id'];
          },
        ];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          actor_name: string;
          actor_role: string | null;
          action: string;
          resource_type: string;
          resource_id: string;
          details: string | null;
          ip_address: string | null;
          created_at: string;
        };
        Insert: {
          actor_id?: string | null;
          actor_name: string;
          actor_role?: string | null;
          action: string;
          resource_type: string;
          resource_id: string;
          details?: string | null;
          ip_address?: string | null;
        };
        Update: Partial<Database['public']['Tables']['audit_logs']['Insert']>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      next_internal_number: {
        Args: { p_sequence_key?: string; p_year?: number };
        Returns: string;
      };
      has_permission: {
        Args: { p_permission: string };
        Returns: boolean;
      };
      is_active_profile: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
