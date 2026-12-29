export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      application_ai_scores: {
        Row: {
          answers_version: string;
          application_id: string;
          ask: string | null;
          confidence: string;
          fit: number;
          founder: number;
          growth: number;
          offer: number;
          proof: number;
          rated_at: string;
          verify: string | null;
          why: string;
        };
        ComputedFields: never;
        Insert: {
          answers_version: string;
          application_id: string;
          ask?: string | null;
          confidence: string;
          fit: number;
          founder: number;
          growth: number;
          offer: number;
          proof: number;
          rated_at?: string;
          verify?: string | null;
          why: string;
        };
        Update: {
          answers_version?: string;
          application_id?: string;
          ask?: string | null;
          confidence?: string;
          fit?: number;
          founder?: number;
          growth?: number;
          offer?: number;
          proof?: number;
          rated_at?: string;
          verify?: string | null;
          why?: string;
        };
        Relationships: [
          {
            foreignKeyName: "application_ai_scores_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: true;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
        ];
      };
      application_answer_edits: {
        Row: {
          after: Json | null;
          application_id: string;
          before: Json | null;
          edited_at: string;
          edited_by: string | null;
          field: string;
          id: number;
          private: boolean;
          step: string;
        };
        ComputedFields: never;
        Insert: {
          after?: Json | null;
          application_id: string;
          before?: Json | null;
          edited_at?: string;
          edited_by?: string | null;
          field: string;
          id?: never;
          private?: boolean;
          step: string;
        };
        Update: {
          after?: Json | null;
          application_id?: string;
          before?: Json | null;
          edited_at?: string;
          edited_by?: string | null;
          field?: string;
          id?: never;
          private?: boolean;
          step?: string;
        };
        Relationships: [
          {
            foreignKeyName: "application_answer_edits_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: false;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "application_answer_edits_edited_by_fkey";
            columns: ["edited_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      application_assignees: {
        Row: {
          application_id: string;
          assigned_at: string;
          assigned_by: string | null;
          assignee_id: string;
        };
        ComputedFields: never;
        Insert: {
          application_id: string;
          assigned_at?: string;
          assigned_by?: string | null;
          assignee_id: string;
        };
        Update: {
          application_id?: string;
          assigned_at?: string;
          assigned_by?: string | null;
          assignee_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "application_assignees_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: true;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "application_assignees_assigned_by_fkey";
            columns: ["assigned_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "application_assignees_assignee_id_fkey";
            columns: ["assignee_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      application_categories: {
        Row: {
          application_id: string;
          sectors: string[];
          segments: string[];
          set_at: string;
          set_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          application_id: string;
          sectors?: string[];
          segments?: string[];
          set_at?: string;
          set_by?: string | null;
        };
        Update: {
          application_id?: string;
          sectors?: string[];
          segments?: string[];
          set_at?: string;
          set_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "application_categories_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: true;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "application_categories_set_by_fkey";
            columns: ["set_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      application_cofounders: {
        Row: {
          application_id: string;
          background: string | null;
          created_at: string;
          email: string;
          full_name: string | null;
          id: string;
          invite_status: Database["public"]["Enums"]["cofounder_invite_status"];
          invited_profile_id: string | null;
          linkedin_url: string | null;
          position: number;
          role: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          application_id: string;
          background?: string | null;
          created_at?: string;
          email: string;
          full_name?: string | null;
          id?: string;
          invite_status?: Database["public"]["Enums"]["cofounder_invite_status"];
          invited_profile_id?: string | null;
          linkedin_url?: string | null;
          position: number;
          role?: string | null;
          updated_at?: string;
        };
        Update: {
          application_id?: string;
          background?: string | null;
          created_at?: string;
          email?: string;
          full_name?: string | null;
          id?: string;
          invite_status?: Database["public"]["Enums"]["cofounder_invite_status"];
          invited_profile_id?: string | null;
          linkedin_url?: string | null;
          position?: number;
          role?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "application_cofounders_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: false;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "application_cofounders_invited_profile_id_fkey";
            columns: ["invited_profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      application_decisions: {
        Row: {
          application_id: string;
          decided_at: string;
          decided_by: string | null;
          duplicate_of: string | null;
          released_at: string | null;
          status: Database["public"]["Enums"]["decision_status"];
        };
        ComputedFields: never;
        Insert: {
          application_id: string;
          decided_at?: string;
          decided_by?: string | null;
          duplicate_of?: string | null;
          released_at?: string | null;
          status?: Database["public"]["Enums"]["decision_status"];
        };
        Update: {
          application_id?: string;
          decided_at?: string;
          decided_by?: string | null;
          duplicate_of?: string | null;
          released_at?: string | null;
          status?: Database["public"]["Enums"]["decision_status"];
        };
        Relationships: [
          {
            foreignKeyName: "application_decisions_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: true;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "application_decisions_decided_by_fkey";
            columns: ["decided_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "application_decisions_duplicate_of_fkey";
            columns: ["duplicate_of"];
            isOneToOne: false;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
        ];
      };
      application_notes: {
        Row: {
          application_id: string;
          author_id: string | null;
          body: string;
          created_at: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          application_id: string;
          author_id?: string | null;
          body: string;
          created_at?: string;
          id?: string;
        };
        Update: {
          application_id?: string;
          author_id?: string | null;
          body?: string;
          created_at?: string;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "application_notes_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: false;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "application_notes_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      application_reminders: {
        Row: {
          application_id: string;
          id: string;
          sent_at: string;
          sent_by: string | null;
          sent_on: string;
        };
        ComputedFields: never;
        Insert: {
          application_id: string;
          id?: string;
          sent_at?: string;
          sent_by?: string | null;
          sent_on?: string;
        };
        Update: {
          application_id?: string;
          id?: string;
          sent_at?: string;
          sent_by?: string | null;
          sent_on?: string;
        };
        Relationships: [
          {
            foreignKeyName: "application_reminders_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: false;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "application_reminders_sent_by_fkey";
            columns: ["sent_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      application_reviews: {
        Row: {
          application_id: string;
          business: number | null;
          created_at: string;
          fit: number | null;
          founder: number | null;
          id: string;
          notes: string | null;
          recommendation: Database["public"]["Enums"]["review_recommendation"] | null;
          reviewer_id: string | null;
          submitted_at: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          application_id: string;
          business?: number | null;
          created_at?: string;
          fit?: number | null;
          founder?: number | null;
          id?: string;
          notes?: string | null;
          recommendation?: Database["public"]["Enums"]["review_recommendation"] | null;
          reviewer_id?: string | null;
          submitted_at?: string | null;
          updated_at?: string;
        };
        Update: {
          application_id?: string;
          business?: number | null;
          created_at?: string;
          fit?: number | null;
          founder?: number | null;
          id?: string;
          notes?: string | null;
          recommendation?: Database["public"]["Enums"]["review_recommendation"] | null;
          reviewer_id?: string | null;
          submitted_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "application_reviews_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: false;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "application_reviews_reviewer_id_fkey";
            columns: ["reviewer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      applications: {
        Row: {
          answers: NonNullable<Json>;
          answers_updated_at: string;
          applicant_id: string;
          applicant_name: string | null;
          cohort_id: string | null;
          consented_at: string | null;
          created_at: string;
          id: string;
          organisation_name: string | null;
          phone: string | null;
          status: Database["public"]["Enums"]["application_status"];
          status_changed_at: string;
          submitted_at: string | null;
          type: Database["public"]["Enums"]["application_type"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          answers?: NonNullable<Json>;
          answers_updated_at?: string;
          applicant_id?: string;
          applicant_name?: string | null;
          cohort_id?: string | null;
          consented_at?: string | null;
          created_at?: string;
          id?: string;
          organisation_name?: string | null;
          phone?: string | null;
          status?: Database["public"]["Enums"]["application_status"];
          status_changed_at?: string;
          submitted_at?: string | null;
          type: Database["public"]["Enums"]["application_type"];
          updated_at?: string;
        };
        Update: {
          answers?: NonNullable<Json>;
          answers_updated_at?: string;
          applicant_id?: string;
          applicant_name?: string | null;
          cohort_id?: string | null;
          consented_at?: string | null;
          created_at?: string;
          id?: string;
          organisation_name?: string | null;
          phone?: string | null;
          status?: Database["public"]["Enums"]["application_status"];
          status_changed_at?: string;
          submitted_at?: string | null;
          type?: Database["public"]["Enums"]["application_type"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "applications_applicant_id_fkey";
            columns: ["applicant_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "applications_cohort_id_fkey";
            columns: ["cohort_id"];
            isOneToOne: false;
            referencedRelation: "cohorts";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_log: {
        Row: {
          action: string;
          actor_id: string | null;
          after: Json | null;
          application_id: string | null;
          before: Json | null;
          created_at: string;
          id: number;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          after?: Json | null;
          application_id?: string | null;
          before?: Json | null;
          created_at?: string;
          id?: never;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          after?: Json | null;
          application_id?: string | null;
          before?: Json | null;
          created_at?: string;
          id?: never;
        };
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "audit_log_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: false;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
        ];
      };
      cohorts: {
        Row: {
          applications_close_at: string | null;
          created_at: string;
          ends_on: string | null;
          id: string;
          name: string;
          programme: Database["public"]["Enums"]["cohort_programme"];
          slug: string;
          starts_on: string | null;
          status: Database["public"]["Enums"]["cohort_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          applications_close_at?: string | null;
          created_at?: string;
          ends_on?: string | null;
          id?: string;
          name: string;
          programme: Database["public"]["Enums"]["cohort_programme"];
          slug: string;
          starts_on?: string | null;
          status?: Database["public"]["Enums"]["cohort_status"];
          updated_at?: string;
        };
        Update: {
          applications_close_at?: string | null;
          created_at?: string;
          ends_on?: string | null;
          id?: string;
          name?: string;
          programme?: Database["public"]["Enums"]["cohort_programme"];
          slug?: string;
          starts_on?: string | null;
          status?: Database["public"]["Enums"]["cohort_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      contact_messages: {
        Row: {
          application_type: Database["public"]["Enums"]["application_type"] | null;
          best_time: string | null;
          consented_at: string;
          created_at: string;
          email: string | null;
          handled_at: string | null;
          handled_by: string | null;
          id: string;
          kind: Database["public"]["Enums"]["contact_kind"];
          message: string | null;
          name: string;
          phone: string | null;
          profile_id: string | null;
          sender: Database["public"]["Enums"]["contact_sender"] | null;
        };
        ComputedFields: never;
        Insert: {
          application_type?: Database["public"]["Enums"]["application_type"] | null;
          best_time?: string | null;
          consented_at: string;
          created_at?: string;
          email?: string | null;
          handled_at?: string | null;
          handled_by?: string | null;
          id?: string;
          kind?: Database["public"]["Enums"]["contact_kind"];
          message?: string | null;
          name: string;
          phone?: string | null;
          profile_id?: string | null;
          sender?: Database["public"]["Enums"]["contact_sender"] | null;
        };
        Update: {
          application_type?: Database["public"]["Enums"]["application_type"] | null;
          best_time?: string | null;
          consented_at?: string;
          created_at?: string;
          email?: string | null;
          handled_at?: string | null;
          handled_by?: string | null;
          id?: string;
          kind?: Database["public"]["Enums"]["contact_kind"];
          message?: string | null;
          name?: string;
          phone?: string | null;
          profile_id?: string | null;
          sender?: Database["public"]["Enums"]["contact_sender"] | null;
        };
        Relationships: [
          {
            foreignKeyName: "contact_messages_handled_by_fkey";
            columns: ["handled_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contact_messages_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string | null;
          full_name: string | null;
          id: string;
          phone: string | null;
          roles: Database["public"]["Enums"]["app_role"][];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email?: string | null;
          full_name?: string | null;
          id: string;
          phone?: string | null;
          roles?: Database["public"]["Enums"]["app_role"][];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          full_name?: string | null;
          id?: string;
          phone?: string | null;
          roles?: Database["public"]["Enums"]["app_role"][];
          updated_at?: string;
        };
        Relationships: [];
      };
      result_batches: {
        Row: {
          counts: NonNullable<Json>;
          id: string;
          programme: Database["public"]["Enums"]["application_type"];
          released_at: string;
          released_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          counts?: NonNullable<Json>;
          id?: string;
          programme: Database["public"]["Enums"]["application_type"];
          released_at?: string;
          released_by?: string | null;
        };
        Update: {
          counts?: NonNullable<Json>;
          id?: string;
          programme?: Database["public"]["Enums"]["application_type"];
          released_at?: string;
          released_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "result_batches_released_by_fkey";
            columns: ["released_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      result_emails: {
        Row: {
          application_id: string;
          attempts: number;
          batch_id: string;
          business: string | null;
          claimed_at: string | null;
          created_at: string;
          id: string;
          last_error: string | null;
          name: string | null;
          outcome: Database["public"]["Enums"]["decision_status"];
          provider_id: string | null;
          sent_at: string | null;
          state: Database["public"]["Enums"]["result_email_state"];
          to_email: string | null;
        };
        ComputedFields: never;
        Insert: {
          application_id: string;
          attempts?: number;
          batch_id: string;
          business?: string | null;
          claimed_at?: string | null;
          created_at?: string;
          id?: string;
          last_error?: string | null;
          name?: string | null;
          outcome: Database["public"]["Enums"]["decision_status"];
          provider_id?: string | null;
          sent_at?: string | null;
          state?: Database["public"]["Enums"]["result_email_state"];
          to_email?: string | null;
        };
        Update: {
          application_id?: string;
          attempts?: number;
          batch_id?: string;
          business?: string | null;
          claimed_at?: string | null;
          created_at?: string;
          id?: string;
          last_error?: string | null;
          name?: string | null;
          outcome?: Database["public"]["Enums"]["decision_status"];
          provider_id?: string | null;
          sent_at?: string | null;
          state?: Database["public"]["Enums"]["result_email_state"];
          to_email?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "result_emails_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: true;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "result_emails_batch_id_fkey";
            columns: ["batch_id"];
            isOneToOne: false;
            referencedRelation: "result_batches";
            referencedColumns: ["id"];
          },
        ];
      };
      review_assignments: {
        Row: {
          application_id: string;
          assigned_at: string;
          assigned_by: string | null;
          id: string;
          reviewer_id: string;
          stepped_aside_at: string | null;
          stepped_aside_reason: string | null;
        };
        ComputedFields: never;
        Insert: {
          application_id: string;
          assigned_at?: string;
          assigned_by?: string | null;
          id?: string;
          reviewer_id: string;
          stepped_aside_at?: string | null;
          stepped_aside_reason?: string | null;
        };
        Update: {
          application_id?: string;
          assigned_at?: string;
          assigned_by?: string | null;
          id?: string;
          reviewer_id?: string;
          stepped_aside_at?: string | null;
          stepped_aside_reason?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "review_assignments_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: false;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "review_assignments_assigned_by_fkey";
            columns: ["assigned_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "review_assignments_reviewer_id_fkey";
            columns: ["reviewer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_application_list: {
        Args: { p_type: Database["public"]["Enums"]["application_type"] };
        Returns: {
          answers: Json;
          answers_updated_at: string;
          assigned_to_me: boolean;
          created_at: string;
          decision: Database["public"]["Enums"]["decision_status"];
          duplicate_of: string;
          id: string;
          reviewed_by_me: boolean;
          reviewer_ids: string[];
          reviews_done: number;
          score: number;
          stepped_aside: boolean;
          submitted_at: string;
        }[];
      };
      admin_claim_result_emails: {
        Args: { p_batch: string; p_limit?: number; p_retry_failed?: boolean };
        Returns: {
          application_id: string;
          business: string;
          id: string;
          name: string;
          outcome: Database["public"]["Enums"]["decision_status"];
          to_email: string;
        }[];
      };
      admin_edit_answers: {
        Args: { p_application_id: string; p_changes: Json; p_expected: string; p_promoted: Json };
        Returns: string;
      };
      admin_mark_result_email: {
        Args: { p_error?: string; p_id: string; p_provider_id?: string; p_sent: boolean };
        Returns: undefined;
      };
      admin_release_results: {
        Args: { p_type: Database["public"]["Enums"]["application_type"] };
        Returns: string;
      };
      admin_set_team_roles: {
        Args: { p_profile_id: string; p_roles: Database["public"]["Enums"]["app_role"][] };
        Returns: Database["public"]["Enums"]["app_role"][];
      };
      admin_team_members: {
        Args: Record<PropertyKey, never>;
        Returns: {
          email: string;
          full_name: string;
          id: string;
          last_sign_in_at: string;
          open_reviews: number;
          roles: Database["public"]["Enums"]["app_role"][];
        }[];
      };
      save_application_step: {
        Args: { p_application_id: string; p_step: string; p_values: Json };
        Returns: Json;
      };
    };
    Enums: {
      app_role: "lead" | "reviewer";
      application_status:
        | "draft"
        | "submitted"
        | "in_review"
        | "call_scheduled"
        | "accepted"
        | "waitlisted"
        | "declined"
        | "withdrawn";
      application_type: "local" | "residency" | "host";
      cofounder_invite_status: "pending" | "sent" | "accepted" | "declined";
      cohort_programme: "local" | "residency";
      cohort_status: "planned" | "open" | "closed" | "running" | "completed";
      contact_kind: "message" | "callback";
      contact_sender:
        "local_founder" | "founder" | "homestay_owner" | "mentor" | "partner" | "press" | "other";
      decision_status:
        | "in_review"
        | "interview"
        | "shortlisted"
        | "accepted"
        | "waitlisted"
        | "declined"
        | "duplicate";
      result_email_state: "pending" | "sending" | "sent" | "failed" | "no_email";
      review_recommendation: "accept" | "interview" | "decline";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["lead", "reviewer"],
      application_status: [
        "draft",
        "submitted",
        "in_review",
        "call_scheduled",
        "accepted",
        "waitlisted",
        "declined",
        "withdrawn",
      ],
      application_type: ["local", "residency", "host"],
      cofounder_invite_status: ["pending", "sent", "accepted", "declined"],
      cohort_programme: ["local", "residency"],
      cohort_status: ["planned", "open", "closed", "running", "completed"],
      contact_kind: ["message", "callback"],
      contact_sender: [
        "local_founder",
        "founder",
        "homestay_owner",
        "mentor",
        "partner",
        "press",
        "other",
      ],
      decision_status: [
        "in_review",
        "interview",
        "shortlisted",
        "accepted",
        "waitlisted",
        "declined",
        "duplicate",
      ],
      result_email_state: ["pending", "sending", "sent", "failed", "no_email"],
      review_recommendation: ["accept", "interview", "decline"],
    },
  },
} as const;
