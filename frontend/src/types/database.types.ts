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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      bets: {
        Row: {
          away_goals: number
          created_at: string
          football_match_id: string
          goal_penalty: number | null
          home_goals: number
          id: string
          lobby_id: string
          points: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          away_goals: number
          created_at?: string
          football_match_id: string
          goal_penalty?: number | null
          home_goals: number
          id?: string
          lobby_id: string
          points?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          away_goals?: number
          created_at?: string
          football_match_id?: string
          goal_penalty?: number | null
          home_goals?: number
          id?: string
          lobby_id?: string
          points?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bets_football_match_id_fkey"
            columns: ["football_match_id"]
            isOneToOne: false
            referencedRelation: "football_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bets_lobby_id_fkey"
            columns: ["lobby_id"]
            isOneToOne: false
            referencedRelation: "lobbies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      competitions: {
        Row: {
          area: string | null
          code: string
          emblem_url: string | null
          is_active: boolean
          name: string
          provider: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          code: string
          emblem_url?: string | null
          is_active?: boolean
          name: string
          provider?: string
        }
        Update: {
          area?: string | null
          code?: string
          emblem_url?: string | null
          is_active?: boolean
          name?: string
          provider?: string
        }
        Relationships: []
      }
      football_matches: {
        Row: {
          away_score: number | null
          away_team_crest: string | null
          away_team_name: string
          away_team_short: string | null
          competition_code: string
          external_id: number
          group_name: string | null
          home_score: number | null
          home_team_crest: string | null
          home_team_name: string
          home_team_short: string | null
          id: string
          kickoff_at: string
          last_synced_at: string
          matchday: number | null
          provider: string
          raw: Json | null
          season: string | null
          stage: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          away_score?: number | null
          away_team_crest?: string | null
          away_team_name: string
          away_team_short?: string | null
          competition_code: string
          external_id: number
          group_name?: string | null
          home_score?: number | null
          home_team_crest?: string | null
          home_team_name: string
          home_team_short?: string | null
          id?: string
          kickoff_at: string
          last_synced_at?: string
          matchday?: number | null
          provider?: string
          raw?: Json | null
          season?: string | null
          stage?: string | null
          status: string
        }
        Update: {
          away_score?: number | null
          away_team_crest?: string | null
          away_team_name?: string
          away_team_short?: string | null
          competition_code?: string
          external_id?: number
          group_name?: string | null
          home_score?: number | null
          home_team_crest?: string | null
          home_team_name?: string
          home_team_short?: string | null
          id?: string
          kickoff_at?: string
          last_synced_at?: string
          matchday?: number | null
          provider?: string
          raw?: Json | null
          season?: string | null
          stage?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "football_matches_competition_code_fkey"
            columns: ["competition_code"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["code"]
          },
        ]
      }
      group_members: {
        Row: {
          group_id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          role?: string
          user_id: string
        }
        Update: {
          group_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          invite_code: string | null
          name: string
          owner: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          invite_code?: string | null
          name: string
          owner?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          invite_code?: string | null
          name?: string
          owner?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "groups_owner_fkey"
            columns: ["owner"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lobbies: {
        Row: {
          bets_visibility: string
          competition_code: string | null
          created_at: string | null
          created_by: string
          game_type: string
          group_id: string | null
          id: string
          mode: string
        }
        ComputedFields: never
        Insert: {
          bets_visibility?: string
          competition_code?: string | null
          created_at?: string | null
          created_by: string
          game_type: string
          group_id?: string | null
          id?: string
          mode?: string
        }
        Update: {
          bets_visibility?: string
          competition_code?: string | null
          created_at?: string | null
          created_by?: string
          game_type?: string
          group_id?: string | null
          id?: string
          mode?: string
        }
        Relationships: [
          {
            foreignKeyName: "lobbies_competition_code_fkey"
            columns: ["competition_code"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "lobbies_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lobbies_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      lobby_members: {
        Row: {
          created_at: string
          id: string
          lobby_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          lobby_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          lobby_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lobby_members_lobby_id_fkey"
            columns: ["lobby_id"]
            isOneToOne: false
            referencedRelation: "lobbies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lobby_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      match_participants: {
        Row: {
          match_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          match_id: string
          user_id: string
        }
        Update: {
          match_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_participants_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      match_scores: {
        Row: {
          match_id: string
          score: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          match_id: string
          score: number
          user_id: string
        }
        Update: {
          match_id?: string
          score?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_scores_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          created_at: string
          created_by: string
          game_name: string
          id: string
          lobby_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          game_name?: string
          id?: string
          lobby_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          game_name?: string
          id?: string
          lobby_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matches_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_lobby_id_fkey"
            columns: ["lobby_id"]
            isOneToOne: false
            referencedRelation: "lobbies"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string | null
          email: string
          id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email: string
          id: string
          username: string
        }
        Update: {
          created_at?: string | null
          email?: string
          id?: string
          username?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calculate_bet_score: {
        Args: {
          bet_away: number
          bet_home: number
          result_away: number
          result_home: number
        }
        Returns: Record<string, unknown>
      }
      create_group: {
        Args: { input_description: string; input_name: string }
        Returns: string
      }
      create_match: {
        Args: {
          input_game_name: string
          input_lobby_id: string
          input_participants: Json
        }
        Returns: string
      }
      create_match_with_scores: {
        Args: { input_lobby_id: string; input_participants: Json }
        Returns: string
      }
      delete_group: { Args: { input_group_id: string }; Returns: undefined }
      delete_group_member: {
        Args: { target_group_id: string; target_user_id: string }
        Returns: undefined
      }
      delete_lobby: { Args: { input_lobby_id: string }; Returns: undefined }
      delete_match: { Args: { input_match_id: string }; Returns: undefined }
      get_betting_leaderboard: {
        Args: { input_lobby_id: string }
        Returns: {
          exact_hits: number
          settled_bets: number
          total_goal_penalty: number
          total_points: number
          user_id: string
          username: string
        }[]
      }
      get_email_by_username: {
        Args: { input_username: string }
        Returns: string
      }
      get_group_leaderboard: {
        Args: { input_group_id: string }
        Returns: {
          total_score: number
          user_id: string
          username: string
        }[]
      }
      get_lobby_leaderboard: {
        Args: { input_lobby_id: string }
        Returns: {
          total_score: number
          user_id: string
          username: string
        }[]
      }
      is_group_member: { Args: { group_id: string }; Returns: boolean }
      is_lobby_member: { Args: { p_lobby_id: string }; Returns: boolean }
      is_match_accessible: { Args: { p_match_id: string }; Returns: boolean }
      join_group_by_code: { Args: { code: string }; Returns: string }
      leave_group: { Args: { input_group_id: string }; Returns: undefined }
      leave_lobby: { Args: { input_lobby_id: string }; Returns: undefined }
      policz_uczestnikow: { Args: Record<PropertyKey, never>; Returns: number }
      request_football_sync: {
        Args: { competition_codes?: string[] }
        Returns: number
      }
      upsert_bet: {
        Args: {
          input_away_goals: number
          input_football_match_id: string
          input_home_goals: number
          input_lobby_id: string
        }
        Returns: string
      }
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
