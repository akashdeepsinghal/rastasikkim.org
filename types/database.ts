export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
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
      application_reviews: {
        Row: {
          application_id: string;
          created_at: string;
          id: string;
          notes: string | null;
          reviewer_id: string | null;
          score: number | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          application_id: string;
          created_at?: string;
          id?: string;
          notes?: string | null;
          reviewer_id?: string | null;
          score?: number | null;
          updated_at?: string;
        };
        Update: {
          application_id?: string;
          created_at?: string;
          id?: string;
          notes?: string | null;
          reviewer_id?: string | null;
          score?: number | null;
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
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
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
    },
  },
} as const;
