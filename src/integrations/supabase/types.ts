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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      collections: {
        Row: {
          collected_at: string
          created_at: string
          created_by: string | null
          id: string
          laboratory: string | null
          notes: string | null
          point_id: string
          report_file_path: string | null
          report_number: string | null
          responsible: string
          source: string
          weather: Database["public"]["Enums"]["weather_condition"] | null
        }
        Insert: {
          collected_at?: string
          created_at?: string
          created_by?: string | null
          id?: string
          laboratory?: string | null
          notes?: string | null
          point_id: string
          report_file_path?: string | null
          report_number?: string | null
          responsible?: string
          source?: string
          weather?: Database["public"]["Enums"]["weather_condition"] | null
        }
        Update: {
          collected_at?: string
          created_at?: string
          created_by?: string | null
          id?: string
          laboratory?: string | null
          notes?: string | null
          point_id?: string
          report_file_path?: string | null
          report_number?: string | null
          responsible?: string
          source?: string
          weather?: Database["public"]["Enums"]["weather_condition"] | null
        }
        Relationships: [
          {
            foreignKeyName: "collections_point_id_fkey"
            columns: ["point_id"]
            isOneToOne: false
            referencedRelation: "sampling_points"
            referencedColumns: ["id"]
          },
        ]
      }
      parameters: {
        Row: {
          acronym: string
          active: boolean
          alert_pct: number
          aliases: string[]
          analysis_type: Database["public"]["Enums"]["analysis_type"]
          created_at: string
          decimals: number
          id: string
          legislation: string | null
          max_value: number | null
          min_value: number | null
          name: string
          removal_min_pct: number | null
          sort_order: number
          target_value: number | null
          unit: string
        }
        Insert: {
          acronym: string
          active?: boolean
          alert_pct?: number
          aliases?: string[]
          analysis_type?: Database["public"]["Enums"]["analysis_type"]
          created_at?: string
          decimals?: number
          id?: string
          legislation?: string | null
          max_value?: number | null
          min_value?: number | null
          name: string
          removal_min_pct?: number | null
          sort_order?: number
          target_value?: number | null
          unit?: string
        }
        Update: {
          acronym?: string
          active?: boolean
          alert_pct?: number
          aliases?: string[]
          analysis_type?: Database["public"]["Enums"]["analysis_type"]
          created_at?: string
          decimals?: number
          id?: string
          legislation?: string | null
          max_value?: number | null
          min_value?: number | null
          name?: string
          removal_min_pct?: number | null
          sort_order?: number
          target_value?: number | null
          unit?: string
        }
        Relationships: []
      }
      point_parameters: {
        Row: {
          created_at: string
          frequency: Database["public"]["Enums"]["collection_frequency"]
          id: string
          max_value: number | null
          min_value: number | null
          parameter_id: string
          point_id: string
        }
        Insert: {
          created_at?: string
          frequency?: Database["public"]["Enums"]["collection_frequency"]
          id?: string
          max_value?: number | null
          min_value?: number | null
          parameter_id: string
          point_id: string
        }
        Update: {
          created_at?: string
          frequency?: Database["public"]["Enums"]["collection_frequency"]
          id?: string
          max_value?: number | null
          min_value?: number | null
          parameter_id?: string
          point_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "point_parameters_parameter_id_fkey"
            columns: ["parameter_id"]
            isOneToOne: false
            referencedRelation: "parameters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "point_parameters_point_id_fkey"
            columns: ["point_id"]
            isOneToOne: false
            referencedRelation: "sampling_points"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string
          id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string
          id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
        }
        Relationships: []
      }
      results: {
        Row: {
          collection_id: string
          corrective_action: string | null
          created_at: string
          id: string
          parameter_id: string
          qualifier: string | null
          status: Database["public"]["Enums"]["result_status"]
          value: number
        }
        Insert: {
          collection_id: string
          corrective_action?: string | null
          created_at?: string
          id?: string
          parameter_id: string
          qualifier?: string | null
          status?: Database["public"]["Enums"]["result_status"]
          value: number
        }
        Update: {
          collection_id?: string
          corrective_action?: string | null
          created_at?: string
          id?: string
          parameter_id?: string
          qualifier?: string | null
          status?: Database["public"]["Enums"]["result_status"]
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "results_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "results_parameter_id_fkey"
            columns: ["parameter_id"]
            isOneToOne: false
            referencedRelation: "parameters"
            referencedColumns: ["id"]
          },
        ]
      }
      sampling_points: {
        Row: {
          active: boolean
          aliases: string[]
          code: string
          created_at: string
          description: string | null
          evaluate_compliance: boolean
          id: string
          name: string
          role: Database["public"]["Enums"]["point_role"]
          sort_order: number
        }
        Insert: {
          active?: boolean
          aliases?: string[]
          code: string
          created_at?: string
          description?: string | null
          evaluate_compliance?: boolean
          id?: string
          name: string
          role?: Database["public"]["Enums"]["point_role"]
          sort_order?: number
        }
        Update: {
          active?: boolean
          aliases?: string[]
          code?: string
          created_at?: string
          description?: string | null
          evaluate_compliance?: boolean
          id?: string
          name?: string
          role?: Database["public"]["Enums"]["point_role"]
          sort_order?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      v_results: {
        Row: {
          acronym: string | null
          collected_at: string | null
          collection_id: string | null
          corrective_action: string | null
          created_by: string | null
          id: string | null
          laboratory: string | null
          parameter_id: string | null
          parameter_name: string | null
          point_code: string | null
          point_id: string | null
          point_name: string | null
          point_role: Database["public"]["Enums"]["point_role"] | null
          qualifier: string | null
          report_number: string | null
          responsible: string | null
          source: string | null
          status: Database["public"]["Enums"]["result_status"] | null
          unit: string | null
          value: number | null
          weather: Database["public"]["Enums"]["weather_condition"] | null
        }
        Relationships: [
          {
            foreignKeyName: "collections_point_id_fkey"
            columns: ["point_id"]
            isOneToOne: false
            referencedRelation: "sampling_points"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "results_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "results_parameter_id_fkey"
            columns: ["parameter_id"]
            isOneToOne: false
            referencedRelation: "parameters"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      evaluate_result_status: {
        Args: { _alert_pct: number; _max: number; _min: number; _value: number }
        Returns: Database["public"]["Enums"]["result_status"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_team_member: { Args: { _user_id: string }; Returns: boolean }
      plan_last_results: {
        Args: never
        Returns: {
          last_at: string
          parameter_id: string
          point_id: string
        }[]
      }
    }
    Enums: {
      analysis_type: "interna" | "externa"
      app_role: "admin" | "operador"
      collection_frequency:
        | "diaria"
        | "semanal"
        | "quinzenal"
        | "mensal"
        | "bimestral"
        | "trimestral"
        | "semestral"
      point_role: "entrada" | "intermediario" | "saida" | "receptor"
      result_status: "conforme" | "alerta" | "nao_conforme" | "sem_limite"
      weather_condition: "sol" | "nublado" | "chuva"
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
    Enums: {
      analysis_type: ["interna", "externa"],
      app_role: ["admin", "operador"],
      collection_frequency: [
        "diaria",
        "semanal",
        "quinzenal",
        "mensal",
        "bimestral",
        "trimestral",
        "semestral",
      ],
      point_role: ["entrada", "intermediario", "saida", "receptor"],
      result_status: ["conforme", "alerta", "nao_conforme", "sem_limite"],
      weather_condition: ["sol", "nublado", "chuva"],
    },
  },
} as const
