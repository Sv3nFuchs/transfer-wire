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
      alert_reads: {
        Row: {
          event_key: string
          read_at: string
          user_id: string
        }
        Insert: {
          event_key: string
          read_at?: string
          user_id: string
        }
        Update: {
          event_key?: string
          read_at?: string
          user_id?: string
        }
        Relationships: []
      }
      clubs: {
        Row: {
          city: string | null
          country: string
          country_code: string | null
          created_at: string
          created_by: string | null
          description: string | null
          everysport_id: string | null
          founded_year: number | null
          id: string
          level: string | null
          logo_url: string | null
          name: string
          org_type: string
        }
        Insert: {
          city?: string | null
          country?: string
          country_code?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          everysport_id?: string | null
          founded_year?: number | null
          id?: string
          level?: string | null
          logo_url?: string | null
          name: string
          org_type?: string
        }
        Update: {
          city?: string | null
          country?: string
          country_code?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          everysport_id?: string | null
          founded_year?: number | null
          id?: string
          level?: string | null
          logo_url?: string | null
          name?: string
          org_type?: string
        }
        Relationships: []
      }
      conversation_members: {
        Row: {
          conversation_id: string
          last_read_at: string
          user_id: string
        }
        Insert: {
          conversation_id: string
          last_read_at?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          last_read_at?: string
          user_id?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          created_at: string
          created_by: string
          id: string
          subject_id: string | null
          subject_type: string | null
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          subject_id?: string | null
          subject_type?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          subject_id?: string | null
          subject_type?: string | null
        }
        Relationships: []
      }
      message_reports: {
        Row: {
          conversation_id: string
          created_at: string
          id: string
          message_body: string
          message_id: string
          reason: string
          reported_user_id: string
          reporter_id: string
          status: string
        }
        Insert: {
          conversation_id: string
          created_at?: string
          id?: string
          message_body: string
          message_id: string
          reason: string
          reported_user_id: string
          reporter_id: string
          status?: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          id?: string
          message_body?: string
          message_id?: string
          reason?: string
          reported_user_id?: string
          reporter_id?: string
          status?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          edited_at: string | null
          unsent_at: string | null
          body: string
          conversation_id: string
          created_at: string
          id: string
          sender_id: string
        }
        Insert: {
          edited_at?: string | null
          unsent_at?: string | null
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          sender_id: string
        }
        Update: {
          edited_at?: string | null
          unsent_at?: string | null
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          sender_id?: string
        }
        Relationships: []
      }
      messaging_profiles: {
        Row: {
          adult_confirmed_at: string
          created_at: string
          display_name: string
          user_id: string
        }
        Insert: {
          adult_confirmed_at?: string
          created_at?: string
          display_name: string
          user_id: string
        }
        Update: {
          adult_confirmed_at?: string
          created_at?: string
          display_name?: string
          user_id?: string
        }
        Relationships: []
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          id: string
          target_id: string
          target_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          target_id: string
          target_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          target_id?: string
          target_type?: string
          user_id?: string
        }
        Relationships: []
      }
      league_standings: {
        Row: {
          drawn: number
          everysport_team_id: string
          goals_against: number
          goals_for: number
          id: string
          league: string
          lost: number
          played: number
          points: number
          position: number
          team_logo_url: string | null
          team_name: string
          updated_at: string
          won: number
        }
        Insert: {
          drawn?: number
          everysport_team_id: string
          goals_against?: number
          goals_for?: number
          id?: string
          league: string
          lost?: number
          played?: number
          points?: number
          position: number
          team_logo_url?: string | null
          team_name: string
          updated_at?: string
          won?: number
        }
        Update: {
          drawn?: number
          everysport_team_id?: string
          goals_against?: number
          goals_for?: number
          id?: string
          league?: string
          lost?: number
          played?: number
          points?: number
          position?: number
          team_logo_url?: string | null
          team_name?: string
          updated_at?: string
          won?: number
        }
        Relationships: []
      }
      league_matches: {
        Row: {
          away_logo_url: string | null
          away_name: string
          away_score: number | null
          competition: string | null
          external_id: string
          home_logo_url: string | null
          home_name: string
          home_score: number | null
          id: string
          league: string
          match_date: string
          updated_at: string
        }
        Insert: {
          away_logo_url?: string | null
          away_name: string
          away_score?: number | null
          competition?: string | null
          external_id: string
          home_logo_url?: string | null
          home_name: string
          home_score?: number | null
          id?: string
          league: string
          match_date: string
          updated_at?: string
        }
        Update: {
          away_logo_url?: string | null
          away_name?: string
          away_score?: number | null
          competition?: string | null
          external_id?: string
          home_logo_url?: string | null
          home_name?: string
          home_score?: number | null
          id?: string
          league?: string
          match_date?: string
          updated_at?: string
        }
        Relationships: []
      }
      match_player_ratings: {
        Row: {
          aerial_duels_won: number | null
          assists: number | null
          clearances: number | null
          created_at: string
          created_by: string | null
          dribbles_completed: number | null
          goals_scored: number
          id: string
          injured_off: boolean
          interceptions: number | null
          key_passes: number | null
          match_id: string
          minute_off: number | null
          minutes_played: number | null
          passes_attempted: number | null
          passes_completed: number | null
          player_id: string
          rating: number | null
          season: string
          shots: number | null
          shots_on_target: number | null
          tackles_won: number | null
          team_id: string
          updated_at: string
        }
        Insert: {
          aerial_duels_won?: number | null
          assists?: number | null
          clearances?: number | null
          created_at?: string
          created_by?: string | null
          dribbles_completed?: number | null
          goals_scored?: number
          id?: string
          injured_off?: boolean
          interceptions?: number | null
          key_passes?: number | null
          match_id: string
          minute_off?: number | null
          minutes_played?: number | null
          passes_attempted?: number | null
          passes_completed?: number | null
          player_id: string
          rating?: number | null
          season: string
          shots?: number | null
          shots_on_target?: number | null
          tackles_won?: number | null
          team_id: string
          updated_at?: string
        }
        Update: {
          aerial_duels_won?: number | null
          assists?: number | null
          clearances?: number | null
          created_at?: string
          created_by?: string | null
          dribbles_completed?: number | null
          goals_scored?: number
          id?: string
          injured_off?: boolean
          interceptions?: number | null
          key_passes?: number | null
          match_id?: string
          minute_off?: number | null
          minutes_played?: number | null
          passes_attempted?: number | null
          passes_completed?: number | null
          player_id?: string
          rating?: number | null
          season?: string
          shots?: number | null
          shots_on_target?: number | null
          tackles_won?: number | null
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_player_ratings_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_player_ratings_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_player_ratings_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          competition: string | null
          created_at: string
          created_by: string | null
          external_id: string | null
          external_source: string | null
          home_away: string
          id: string
          match_date: string
          notes: string | null
          opponent_club_id: string | null
          opponent_logo_url: string | null
          opponent_name: string
          opponent_score: number | null
          team_id: string
          team_score: number | null
          updated_at: string
        }
        Insert: {
          competition?: string | null
          created_at?: string
          created_by?: string | null
          external_id?: string | null
          external_source?: string | null
          home_away?: string
          id?: string
          match_date: string
          notes?: string | null
          opponent_club_id?: string | null
          opponent_logo_url?: string | null
          opponent_name: string
          opponent_score?: number | null
          team_id: string
          team_score?: number | null
          updated_at?: string
        }
        Update: {
          competition?: string | null
          created_at?: string
          created_by?: string | null
          external_id?: string | null
          external_source?: string | null
          home_away?: string
          id?: string
          match_date?: string
          notes?: string | null
          opponent_club_id?: string | null
          opponent_logo_url?: string | null
          opponent_name?: string
          opponent_score?: number | null
          team_id?: string
          team_score?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "matches_opponent_club_id_fkey"
            columns: ["opponent_club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      player_season_stats: {
        Row: {
          average_rating: number | null
          goals: number
          id: string
          league: string | null
          matches_played: number
          player_id: string
          rated_matches: number
          season: string | null
          team_id: string
          updated_at: string
        }
        Insert: {
          average_rating?: number | null
          goals?: number
          id?: string
          league?: string | null
          matches_played?: number
          player_id: string
          rated_matches?: number
          season?: string | null
          team_id: string
          updated_at?: string
        }
        Update: {
          average_rating?: number | null
          goals?: number
          id?: string
          league?: string | null
          matches_played?: number
          player_id?: string
          rated_matches?: number
          season?: string | null
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_season_stats_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_season_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      players: {
        Row: {
          bio: string | null
          birth_date: string | null
          birth_year: number | null
          birthplace: string | null
          birthplace_country_code: string | null
          birthplace_state: string | null
          club_id: string | null
          created_at: string
          created_by: string | null
          flag_1: string | null
          flag_2: string | null
          full_name: string
          height_cm: number | null
          injury_expected_return: string | null
          injury_note: string | null
          injury_since: string | null
          injury_status: string | null
          highlight_video_url: string | null
          id: string
          nationality: string | null
          photo_url: string | null
          position: string | null
          preferred_foot: string | null
          shirt_number: number | null
          team_id: string | null
        }
        Insert: {
          bio?: string | null
          birth_date?: string | null
          birth_year?: number | null
          birthplace?: string | null
          birthplace_country_code?: string | null
          birthplace_state?: string | null
          club_id?: string | null
          created_at?: string
          created_by?: string | null
          flag_1?: string | null
          flag_2?: string | null
          full_name: string
          height_cm?: number | null
          injury_expected_return?: string | null
          injury_note?: string | null
          injury_since?: string | null
          injury_status?: string | null
          highlight_video_url?: string | null
          id?: string
          nationality?: string | null
          photo_url?: string | null
          position?: string | null
          preferred_foot?: string | null
          shirt_number?: number | null
          team_id?: string | null
        }
        Update: {
          bio?: string | null
          birth_date?: string | null
          birth_year?: number | null
          birthplace?: string | null
          birthplace_country_code?: string | null
          birthplace_state?: string | null
          club_id?: string | null
          created_at?: string
          created_by?: string | null
          flag_1?: string | null
          flag_2?: string | null
          full_name?: string
          height_cm?: number | null
          injury_expected_return?: string | null
          injury_note?: string | null
          injury_since?: string | null
          injury_status?: string | null
          highlight_video_url?: string | null
          id?: string
          nationality?: string | null
          photo_url?: string | null
          position?: string | null
          preferred_foot?: string | null
          shirt_number?: number | null
          team_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "players_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "players_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
        }
        Insert: {
          created_at?: string
          display_name?: string
          id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
        }
        Relationships: []
      }
      team_memberships: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          player_id: string
          team_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          player_id: string
          team_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          player_id?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_memberships_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_memberships_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          age_group: string | null
          club_id: string
          created_at: string
          created_by: string | null
          everysport_url: string | null
          id: string
          league: string | null
          name: string
          roster_url: string | null
          season: string | null
        }
        Insert: {
          age_group?: string | null
          club_id: string
          created_at?: string
          created_by?: string | null
          everysport_url?: string | null
          id?: string
          league?: string | null
          name: string
          roster_url?: string | null
          season?: string | null
        }
        Update: {
          age_group?: string | null
          club_id?: string
          created_at?: string
          created_by?: string | null
          everysport_url?: string | null
          id?: string
          league?: string | null
          name?: string
          roster_url?: string | null
          season?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "teams_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      transfers: {
        Row: {
          created_at: string
          created_by: string | null
          end_date: string | null
          from_club_id: string | null
          from_club_name: string | null
          id: string
          note: string | null
          org_type: string
          player_id: string
          to_club_id: string | null
          to_club_name: string | null
          transfer_date: string | null
          transfer_type: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          from_club_id?: string | null
          from_club_name?: string | null
          id?: string
          note?: string | null
          org_type?: string
          player_id: string
          to_club_id?: string | null
          to_club_name?: string | null
          transfer_date?: string | null
          transfer_type?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          from_club_id?: string | null
          from_club_name?: string | null
          id?: string
          note?: string | null
          org_type?: string
          player_id?: string
          to_club_id?: string | null
          to_club_name?: string | null
          transfer_date?: string | null
          transfer_type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transfers_from_club_id_fkey"
            columns: ["from_club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfers_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfers_to_club_id_fkey"
            columns: ["to_club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      player_stat_totals: {
        Row: {
          aerial_duels_won: number | null
          assists: number | null
          clearances: number | null
          dribbles_completed: number | null
          goals: number | null
          interceptions: number | null
          key_passes: number | null
          league: string | null
          matches: number | null
          minutes: number | null
          passes_attempted: number | null
          passes_completed: number | null
          player_id: string | null
          season: string | null
          shots: number | null
          shots_on_target: number | null
          tackles_won: number | null
          team_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      can_message: {
        Args: { _user: string }
        Returns: boolean
      }
      report_message: {
        Args: { _message: string; _reason: string }
        Returns: undefined
      }
      start_conversation: {
        Args: { _body: string; _recipient: string; _subject_id: string; _subject_type: string }
        Returns: string
      }
      unread_message_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
