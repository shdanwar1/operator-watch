export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      automation_health: {
        Row: {
          attempted_at: string
          counters: NonNullable<Json>
          duration_ms: number
          error_code: string | null
          finished_at: string
          last_error_at: string | null
          last_error_code: string | null
          last_success_at: string | null
          outcome: string
          process: string
          stages: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          attempted_at: string
          counters?: NonNullable<Json>
          duration_ms?: number
          error_code?: string | null
          finished_at: string
          last_error_at?: string | null
          last_error_code?: string | null
          last_success_at?: string | null
          outcome: string
          process: string
          stages?: NonNullable<Json>
        }
        Update: {
          attempted_at?: string
          counters?: NonNullable<Json>
          duration_ms?: number
          error_code?: string | null
          finished_at?: string
          last_error_at?: string | null
          last_error_code?: string | null
          last_success_at?: string | null
          outcome?: string
          process?: string
          stages?: NonNullable<Json>
        }
        Relationships: []
      }
      calendar_classes: {
        Row: {
          created_at: string
          dmc_class_id: string | null
          dmc_instructor_id: string | null
          end_time: string
          id: string
          operator: string
          scheduled_shift_id: string | null
          specific_date: string
          start_time: string
          status: string
          uid: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dmc_class_id?: string | null
          dmc_instructor_id?: string | null
          end_time: string
          id?: string
          operator: string
          scheduled_shift_id?: string | null
          specific_date: string
          start_time: string
          status?: string
          uid: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          dmc_class_id?: string | null
          dmc_instructor_id?: string | null
          end_time?: string
          id?: string
          operator?: string
          scheduled_shift_id?: string | null
          specific_date?: string
          start_time?: string
          status?: string
          uid?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_classes_dmc_class_id_fkey"
            columns: ["dmc_class_id"]
            isOneToOne: false
            referencedRelation: "dmc_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_classes_dmc_instructor_id_fkey"
            columns: ["dmc_instructor_id"]
            isOneToOne: false
            referencedRelation: "dmc_instructors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_classes_scheduled_shift_id_fkey"
            columns: ["scheduled_shift_id"]
            isOneToOne: false
            referencedRelation: "scheduled_shifts"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_sync_channels: {
        Row: {
          expires_at: string
          shift_id: string
          topic: string
        }
        ComputedFields: never
        Insert: {
          expires_at?: string
          shift_id: string
          topic?: string
        }
        Update: {
          expires_at?: string
          shift_id?: string
          topic?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_sync_channels_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: true
            referencedRelation: "shifts"
            referencedColumns: ["id"]
          },
        ]
      }
      class_timecodes: {
        Row: {
          class_date: string | null
          class_id: string
          class_name: string | null
          operator: string
          state: NonNullable<Json>
          teacher_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_date?: string | null
          class_id: string
          class_name?: string | null
          operator: string
          state?: NonNullable<Json>
          teacher_name?: string | null
          updated_at?: string
        }
        Update: {
          class_date?: string | null
          class_id?: string
          class_name?: string | null
          operator?: string
          state?: NonNullable<Json>
          teacher_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      deleted_shift_events: {
        Row: {
          created_at: string
          external_event_id: string
          id: string
          operator_name: string
          specific_date: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          external_event_id: string
          id?: string
          operator_name: string
          specific_date?: string | null
        }
        Update: {
          created_at?: string
          external_event_id?: string
          id?: string
          operator_name?: string
          specific_date?: string | null
        }
        Relationships: []
      }
      dmc_classes: {
        Row: {
          category: string | null
          class_name: string
          created_at: string
          description: string | null
          id: string
          level: string | null
          source_class_id: string
          trailer_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          class_name: string
          created_at?: string
          description?: string | null
          id?: string
          level?: string | null
          source_class_id: string
          trailer_id?: string | null
          updated_at?: string
        }
        Update: {
          category?: string | null
          class_name?: string
          created_at?: string
          description?: string | null
          id?: string
          level?: string | null
          source_class_id?: string
          trailer_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      dmc_instructors: {
        Row: {
          bio_info: string | null
          created_at: string
          first_name: string | null
          id: string
          image_url: string | null
          last_name: string | null
          source_instructor_id: string
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bio_info?: string | null
          created_at?: string
          first_name?: string | null
          id?: string
          image_url?: string | null
          last_name?: string | null
          source_instructor_id: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          bio_info?: string | null
          created_at?: string
          first_name?: string | null
          id?: string
          image_url?: string | null
          last_name?: string | null
          source_instructor_id?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      dmc_timetable_slots: {
        Row: {
          active: boolean
          active_until: string | null
          created_at: string
          day_local: number
          duration_minutes: number
          id: string
          resumes_on: string | null
          schedule_key: string
          source_class_id: string
          source_instructor_id: string
          source_slot_id: string
          start_time_local: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          active_until?: string | null
          created_at?: string
          day_local: number
          duration_minutes: number
          id?: string
          resumes_on?: string | null
          schedule_key: string
          source_class_id: string
          source_instructor_id: string
          source_slot_id: string
          start_time_local: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          active_until?: string | null
          created_at?: string
          day_local?: number
          duration_minutes?: number
          id?: string
          resumes_on?: string | null
          schedule_key?: string
          source_class_id?: string
          source_instructor_id?: string
          source_slot_id?: string
          start_time_local?: string
          updated_at?: string
        }
        Relationships: []
      }
      operators: {
        Row: {
          calendar_ics_url: string | null
          calendar_last_sync_at: string | null
          commute_minutes: number | null
          commute_route_key: string | null
          created_at: string
          home_label: string | null
          home_lat: number | null
          home_lng: number | null
          id: string
          is_active: boolean
          is_admin: boolean
          pin_hash: string | null
          prefs: NonNullable<Json>
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          calendar_ics_url?: string | null
          calendar_last_sync_at?: string | null
          commute_minutes?: number | null
          commute_route_key?: string | null
          created_at?: string
          home_label?: string | null
          home_lat?: number | null
          home_lng?: number | null
          id?: string
          is_active?: boolean
          is_admin?: boolean
          pin_hash?: string | null
          prefs?: NonNullable<Json>
          updated_at?: string
          username: string
        }
        Update: {
          calendar_ics_url?: string | null
          calendar_last_sync_at?: string | null
          commute_minutes?: number | null
          commute_route_key?: string | null
          created_at?: string
          home_label?: string | null
          home_lat?: number | null
          home_lng?: number | null
          id?: string
          is_active?: boolean
          is_admin?: boolean
          pin_hash?: string | null
          prefs?: NonNullable<Json>
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      push_notification_deliveries: {
        Row: {
          attempts: number
          created_at: string
          devices_failed: number
          devices_sent: number
          expires_at: string | null
          id: string
          last_attempt_at: string | null
          last_error: string | null
          locked_at: string | null
          notification_key: string
          notification_type: string
          operator_id: string
          scheduled_at: string
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          devices_failed?: number
          devices_sent?: number
          expires_at?: string | null
          id?: string
          last_attempt_at?: string | null
          last_error?: string | null
          locked_at?: string | null
          notification_key: string
          notification_type: string
          operator_id: string
          scheduled_at: string
          sent_at?: string | null
          status?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          devices_failed?: number
          devices_sent?: number
          expires_at?: string | null
          id?: string
          last_attempt_at?: string | null
          last_error?: string | null
          locked_at?: string | null
          notification_key?: string
          notification_type?: string
          operator_id?: string
          scheduled_at?: string
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_notification_deliveries_operator_id_fkey"
            columns: ["operator_id"]
            isOneToOne: false
            referencedRelation: "operators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_notification_deliveries_operator_id_fkey"
            columns: ["operator_id"]
            isOneToOne: false
            referencedRelation: "operators_public"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          browser: string | null
          created_at: string
          device_label: string | null
          device_type: string | null
          disabled_at: string | null
          endpoint: string
          id: string
          last_seen_at: string
          operator_id: string
          p256dh: string
          platform: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          auth: string
          browser?: string | null
          created_at?: string
          device_label?: string | null
          device_type?: string | null
          disabled_at?: string | null
          endpoint: string
          id?: string
          last_seen_at?: string
          operator_id: string
          p256dh: string
          platform?: string | null
          user_agent?: string | null
        }
        Update: {
          auth?: string
          browser?: string | null
          created_at?: string
          device_label?: string | null
          device_type?: string | null
          disabled_at?: string | null
          endpoint?: string
          id?: string
          last_seen_at?: string
          operator_id?: string
          p256dh?: string
          platform?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_operator_id_fkey"
            columns: ["operator_id"]
            isOneToOne: false
            referencedRelation: "operators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_subscriptions_operator_id_fkey"
            columns: ["operator_id"]
            isOneToOne: false
            referencedRelation: "operators_public"
            referencedColumns: ["id"]
          },
        ]
      }
      rotation_adjustments: {
        Row: {
          bucket: string | null
          created_at: string
          id: string
          note: string | null
          operator: string
          start_from: string | null
          start_to: string | null
          valid_from: string
          valid_until: string
          weekday: number | null
        }
        ComputedFields: never
        Insert: {
          bucket?: string | null
          created_at?: string
          id?: string
          note?: string | null
          operator: string
          start_from?: string | null
          start_to?: string | null
          valid_from: string
          valid_until: string
          weekday?: number | null
        }
        Update: {
          bucket?: string | null
          created_at?: string
          id?: string
          note?: string | null
          operator?: string
          start_from?: string | null
          start_to?: string | null
          valid_from?: string
          valid_until?: string
          weekday?: number | null
        }
        Relationships: []
      }
      scheduled_shifts: {
        Row: {
          assigned_operator: string | null
          created_at: string
          day_of_week: number | null
          end_time: string
          external_event_id: string | null
          id: string
          label: string | null
          notes: string | null
          specific_date: string
          start_time: string
          status: string
          time_to_leave: string | null
          time_to_leave_attempted_at: string | null
          time_to_leave_calculated_at: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_operator?: string | null
          created_at?: string
          day_of_week?: never
          end_time: string
          external_event_id?: string | null
          id?: string
          label?: string | null
          notes?: string | null
          specific_date: string
          start_time: string
          status?: string
          time_to_leave?: string | null
          time_to_leave_attempted_at?: string | null
          time_to_leave_calculated_at?: string | null
        }
        Update: {
          assigned_operator?: string | null
          created_at?: string
          day_of_week?: never
          end_time?: string
          external_event_id?: string | null
          id?: string
          label?: string | null
          notes?: string | null
          specific_date?: string
          start_time?: string
          status?: string
          time_to_leave?: string | null
          time_to_leave_attempted_at?: string | null
          time_to_leave_calculated_at?: string | null
        }
        Relationships: []
      }
      shifts: {
        Row: {
          auto_checkout_at_end: boolean
          check_in_at: string
          check_out_at: string | null
          checklists: Json | null
          classes: NonNullable<Json>
          created_at: string
          id: string
          live_streams_count: number
          max_checkout_at: string | null
          notes: string | null
          operator_name: string
          scheduled_shift_id: string | null
        }
        ComputedFields: never
        Insert: {
          auto_checkout_at_end?: boolean
          check_in_at?: string
          check_out_at?: string | null
          checklists?: Json | null
          classes?: NonNullable<Json>
          created_at?: string
          id?: string
          live_streams_count?: number
          max_checkout_at?: string | null
          notes?: string | null
          operator_name: string
          scheduled_shift_id?: string | null
        }
        Update: {
          auto_checkout_at_end?: boolean
          check_in_at?: string
          check_out_at?: string | null
          checklists?: Json | null
          classes?: NonNullable<Json>
          created_at?: string
          id?: string
          live_streams_count?: number
          max_checkout_at?: string | null
          notes?: string | null
          operator_name?: string
          scheduled_shift_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shifts_scheduled_shift_id_fkey"
            columns: ["scheduled_shift_id"]
            isOneToOne: false
            referencedRelation: "scheduled_shifts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      operators_public: {
        Row: {
          created_at: string | null
          id: string | null
          is_admin: boolean | null
          updated_at: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          is_admin?: boolean | null
          updated_at?: string | null
          username?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          is_admin?: boolean | null
          updated_at?: string | null
          username?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      admin_create_operator: {
        Args: { p_pin: string; p_username: string }
        Returns: string
      }
      admin_set_operator_active: {
        Args: { p_active: boolean; p_id: string }
        Returns: undefined
      }
      admin_update_operator: {
        Args: { p_id: string; p_pin?: string; p_username?: string }
        Returns: undefined
      }
      apply_checklist_item: {
        Args: { p_item_id: string; p_items: Json; p_patch: Json }
        Returns: Json
      }
      can_receive_checklist_sync: {
        Args: { p_topic: string }
        Returns: boolean
      }
      claim_push_delivery: {
        Args: {
          p_expires_at: string
          p_key: string
          p_max_attempts?: number
          p_operator_id: string
          p_scheduled_at: string
          p_stale_after?: string
          p_type: string
        }
        Returns: {
          attempts: number
          id: string
        }[]
      }
      get_checklist_sync_topic: {
        Args: { p_operator: string; p_shift_id: string }
        Returns: string
      }
      list_operators_for_selection: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          is_admin: boolean
          username: string
        }[]
      }
      push_daily_maintenance: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      push_dispatch_due: { Args: Record<PropertyKey, never>; Returns: boolean }
      push_key_open: {
        Args: { p_key: string; p_operator_id: string }
        Returns: boolean
      }
      record_automation_health: {
        Args: {
          p_attempted_at: string
          p_counters: Json
          p_duration_ms: number
          p_error_code: string
          p_finished_at: string
          p_outcome: string
          p_process: string
          p_stages: Json
        }
        Returns: undefined
      }
      rename_operator: {
        Args: { p_id: string; p_username: string }
        Returns: undefined
      }
      set_operator_home: {
        Args: { p_id: string; p_label: string; p_lat: number; p_lng: number }
        Returns: undefined
      }
      set_operator_pin: {
        Args: { p_id: string; p_pin: string }
        Returns: undefined
      }
      set_operator_username: {
        Args: { p_id: string; p_username: string }
        Returns: undefined
      }
      set_shift_checklist_item: {
        Args: {
          p_class_id: string
          p_completed: boolean
          p_completed_at: string
          p_item_id: string
          p_operator: string
          p_section: string
          p_shift_id: string
        }
        Returns: Json
      }
      set_site_password: { Args: { p_pw: string }; Returns: undefined }
      shift_max_checkout_at: { Args: { p_check_in: string }; Returns: string }
      update_shift_checklists_cas: {
        Args: { p_expected: Json; p_next: Json; p_shift_id: string }
        Returns: Json
      }
      verify_cron_secret: { Args: { _provided: string }; Returns: boolean }
      verify_operator_pin: {
        Args: { p_pin: string; p_username: string }
        Returns: string
      }
      verify_site_password: { Args: { p_pw: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
