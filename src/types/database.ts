// File sinh tự động từ database Supabase (MCP generate_typescript_types). KHÔNG sửa tay.
// Sinh lại mỗi khi chạy migration mới.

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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          auto_collapse: boolean
          default_view: string
          family_name: string
          id: boolean
          show_death_dates: boolean
          updated_at: string
        }
        Insert: {
          auto_collapse?: boolean
          default_view?: string
          family_name?: string
          id?: boolean
          show_death_dates?: boolean
          updated_at?: string
        }
        Update: {
          auto_collapse?: boolean
          default_view?: string
          family_name?: string
          id?: boolean
          show_death_dates?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      marriages: {
        Row: {
          created_at: string
          husband_id: number
          id: number
          married_year: number | null
          spouse_order: number
          status: string
          updated_at: string
          wife_id: number
        }
        Insert: {
          created_at?: string
          husband_id: number
          id?: never
          married_year?: number | null
          spouse_order?: number
          status?: string
          updated_at?: string
          wife_id: number
        }
        Update: {
          created_at?: string
          husband_id?: number
          id?: never
          married_year?: number | null
          spouse_order?: number
          status?: string
          updated_at?: string
          wife_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "marriages_husband_id_fkey"
            columns: ["husband_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marriages_wife_id_fkey"
            columns: ["wife_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          avatar_path: string | null
          bio: string | null
          birth_day: number | null
          birth_month: number | null
          birth_order: number | null
          birth_year: number | null
          burial_place: string | null
          created_at: string
          death_day: number | null
          death_month: number | null
          death_year: number | null
          father_id: number | null
          full_name: string
          gender: string
          generation: number
          gio_lunar_day: number | null
          gio_lunar_leap: boolean
          gio_lunar_month: number | null
          id: number
          is_deceased: boolean
          mother_id: number | null
          nickname: string | null
          occupation: string | null
          updated_at: string
        }
        Insert: {
          avatar_path?: string | null
          bio?: string | null
          birth_day?: number | null
          birth_month?: number | null
          birth_order?: number | null
          birth_year?: number | null
          burial_place?: string | null
          created_at?: string
          death_day?: number | null
          death_month?: number | null
          death_year?: number | null
          father_id?: number | null
          full_name: string
          gender: string
          generation?: number
          gio_lunar_day?: number | null
          gio_lunar_leap?: boolean
          gio_lunar_month?: number | null
          id?: never
          is_deceased?: boolean
          mother_id?: number | null
          nickname?: string | null
          occupation?: string | null
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          bio?: string | null
          birth_day?: number | null
          birth_month?: number | null
          birth_order?: number | null
          birth_year?: number | null
          burial_place?: string | null
          created_at?: string
          death_day?: number | null
          death_month?: number | null
          death_year?: number | null
          father_id?: number | null
          full_name?: string
          gender?: string
          generation?: number
          gio_lunar_day?: number | null
          gio_lunar_leap?: boolean
          gio_lunar_month?: number | null
          id?: never
          is_deceased?: boolean
          mother_id?: number | null
          nickname?: string | null
          occupation?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "members_father_id_fkey"
            columns: ["father_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "members_mother_id_fkey"
            columns: ["mother_id"]
            isOneToOne: false
            referencedRelation: "members"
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
          member_id: number | null
          role: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string
          id: string
          member_id?: number | null
          role?: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          member_id?: number | null
          role?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: true
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
