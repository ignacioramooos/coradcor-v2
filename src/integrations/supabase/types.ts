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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      activity_log: {
        Row: {
          action: string
          created_at: string | null
          id: string
          resource_id: string | null
          resource_type: string | null
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string | null
          id?: string
          resource_id?: string | null
          resource_type?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: string
          resource_id?: string | null
          resource_type?: string | null
          user_id?: string
        }
        Relationships: []
      }
      advisor_feedback: {
        Row: {
          helpful: boolean | null
          id: string
          listener_id: string | null
          logged_at: string | null
          session_id: string | null
          suggestion_text: string | null
        }
        Insert: {
          helpful?: boolean | null
          id?: string
          listener_id?: string | null
          logged_at?: string | null
          session_id?: string | null
          suggestion_text?: string | null
        }
        Update: {
          helpful?: boolean | null
          id?: string
          listener_id?: string | null
          logged_at?: string | null
          session_id?: string | null
          suggestion_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "advisor_feedback_listener_id_fkey"
            columns: ["listener_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "advisor_feedback_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      aura_sessions: {
        Row: {
          ended_at: string | null
          flagged: boolean | null
          id: string
          messages: Json | null
          seeker_id: string | null
          started_at: string | null
        }
        Insert: {
          ended_at?: string | null
          flagged?: boolean | null
          id?: string
          messages?: Json | null
          seeker_id?: string | null
          started_at?: string | null
        }
        Update: {
          ended_at?: string | null
          flagged?: boolean | null
          id?: string
          messages?: Json | null
          seeker_id?: string | null
          started_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "aura_sessions_seeker_id_fkey"
            columns: ["seeker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bottle_letters: {
        Row: {
          claimed_at: string | null
          created_at: string
          expires_at: string
          id: string
          language: string
          letter_text: string
          listener_id: string | null
          responded_at: string | null
          response_text: string | null
          seeker_id: string
          status: string
          topic: string
          updated_at: string
          word_count: number
        }
        Insert: {
          claimed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          language?: string
          letter_text: string
          listener_id?: string | null
          responded_at?: string | null
          response_text?: string | null
          seeker_id: string
          status?: string
          topic?: string
          updated_at?: string
          word_count?: number
        }
        Update: {
          claimed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          language?: string
          letter_text?: string
          listener_id?: string | null
          responded_at?: string | null
          response_text?: string | null
          seeker_id?: string
          status?: string
          topic?: string
          updated_at?: string
          word_count?: number
        }
        Relationships: []
      }
      breathing_sessions: {
        Row: {
          completed: boolean | null
          created_at: string | null
          duration_seconds: number | null
          id: string
          mood_after: string | null
          pattern: string | null
          user_id: string
        }
        Insert: {
          completed?: boolean | null
          created_at?: string | null
          duration_seconds?: number | null
          id?: string
          mood_after?: string | null
          pattern?: string | null
          user_id: string
        }
        Update: {
          completed?: boolean | null
          created_at?: string | null
          duration_seconds?: number | null
          id?: string
          mood_after?: string | null
          pattern?: string | null
          user_id?: string
        }
        Relationships: []
      }
      call_sessions: {
        Row: {
          created_at: string | null
          duration_seconds: number | null
          ended_at: string | null
          id: string
          session_id: string
          started_at: string
        }
        Insert: {
          created_at?: string | null
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          session_id: string
          started_at?: string
        }
        Update: {
          created_at?: string | null
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          session_id?: string
          started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_sessions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_requests: {
        Row: {
          created_at: string
          id: string
          listener_id: string | null
          opening_message: string | null
          requested_language: string | null
          seeker_id: string
          session_id: string | null
          status: string
          title: string
          topic: string
          topics: string[]
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          listener_id?: string | null
          opening_message?: string | null
          requested_language?: string | null
          seeker_id: string
          session_id?: string | null
          status?: string
          title: string
          topic: string
          topics?: string[]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          listener_id?: string | null
          opening_message?: string | null
          requested_language?: string | null
          seeker_id?: string
          session_id?: string | null
          status?: string
          title?: string
          topic?: string
          topics?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_requests_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      counters: {
        Row: {
          count: number
          counter_type: Database["public"]["Enums"]["counter_type"]
          created_at: string
          id: string
          label: string
          last_reset: string | null
          start_date: string
          updated_at: string
          user_id: string
        }
        Insert: {
          count?: number
          counter_type?: Database["public"]["Enums"]["counter_type"]
          created_at?: string
          id?: string
          label: string
          last_reset?: string | null
          start_date?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          count?: number
          counter_type?: Database["public"]["Enums"]["counter_type"]
          created_at?: string
          id?: string
          label?: string
          last_reset?: string | null
          start_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      dashboard_widgets: {
        Row: {
          config: Json | null
          created_at: string | null
          height: number
          id: string
          position_x: number
          position_y: number
          type: string
          user_id: string
          width: number
        }
        Insert: {
          config?: Json | null
          created_at?: string | null
          height?: number
          id?: string
          position_x?: number
          position_y?: number
          type: string
          user_id: string
          width?: number
        }
        Update: {
          config?: Json | null
          created_at?: string | null
          height?: number
          id?: string
          position_x?: number
          position_y?: number
          type?: string
          user_id?: string
          width?: number
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      evaluations: {
        Row: {
          flags_checked: string[] | null
          id: string
          moderator_id: string | null
          notes: string | null
          session_id: string | null
          submitted_at: string | null
        }
        Insert: {
          flags_checked?: string[] | null
          id?: string
          moderator_id?: string | null
          notes?: string | null
          session_id?: string | null
          submitted_at?: string | null
        }
        Update: {
          flags_checked?: string[] | null
          id?: string
          moderator_id?: string | null
          notes?: string | null
          session_id?: string | null
          submitted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "evaluations_moderator_id_fkey"
            columns: ["moderator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      formation_progress: {
        Row: {
          badge_earned_at: string | null
          bot_passed: boolean | null
          created_at: string
          current_score: number | null
          quiz_answers: Json | null
          steps_completed: string[] | null
          updated_at: string
          user_id: string
        }
        Insert: {
          badge_earned_at?: string | null
          bot_passed?: boolean | null
          created_at?: string
          current_score?: number | null
          quiz_answers?: Json | null
          steps_completed?: string[] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          badge_earned_at?: string | null
          bot_passed?: boolean | null
          created_at?: string
          current_score?: number | null
          quiz_answers?: Json | null
          steps_completed?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "formation_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_entries: {
        Row: {
          content: string | null
          created_at: string
          id: string
          listener_id: string | null
          mode: Database["public"]["Enums"]["journal_mode"]
          mood_after: string | null
          mood_before: string | null
          read_at: string | null
          shared_fragment: string | null
          updated_at: string
          user_id: string
          visibility: Database["public"]["Enums"]["journal_visibility"]
        }
        Insert: {
          content?: string | null
          created_at?: string
          id?: string
          listener_id?: string | null
          mode?: Database["public"]["Enums"]["journal_mode"]
          mood_after?: string | null
          mood_before?: string | null
          read_at?: string | null
          shared_fragment?: string | null
          updated_at?: string
          user_id: string
          visibility?: Database["public"]["Enums"]["journal_visibility"]
        }
        Update: {
          content?: string | null
          created_at?: string
          id?: string
          listener_id?: string | null
          mode?: Database["public"]["Enums"]["journal_mode"]
          mood_after?: string | null
          mood_before?: string | null
          read_at?: string | null
          shared_fragment?: string | null
          updated_at?: string
          user_id?: string
          visibility?: Database["public"]["Enums"]["journal_visibility"]
        }
        Relationships: []
      }
      listener_profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          chat_bg_intensity: number | null
          chat_bg_url: string | null
          country: string | null
          created_at: string | null
          email: string | null
          first_name: string | null
          gender: string | null
          id: string
          languages: string[] | null
          last_name: string | null
          preferred_language: string | null
          role: string | null
          theme: string | null
          topics_avoid: string[] | null
          topics_comfortable: string[] | null
          topics_lived_experience: string[] | null
          updated_at: string | null
          user_id: string
          username: string | null
          verified_agreements: boolean | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          chat_bg_intensity?: number | null
          chat_bg_url?: string | null
          country?: string | null
          created_at?: string | null
          email?: string | null
          first_name?: string | null
          gender?: string | null
          id?: string
          languages?: string[] | null
          last_name?: string | null
          preferred_language?: string | null
          role?: string | null
          theme?: string | null
          topics_avoid?: string[] | null
          topics_comfortable?: string[] | null
          topics_lived_experience?: string[] | null
          updated_at?: string | null
          user_id: string
          username?: string | null
          verified_agreements?: boolean | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          chat_bg_intensity?: number | null
          chat_bg_url?: string | null
          country?: string | null
          created_at?: string | null
          email?: string | null
          first_name?: string | null
          gender?: string | null
          id?: string
          languages?: string[] | null
          last_name?: string | null
          preferred_language?: string | null
          role?: string | null
          theme?: string | null
          topics_avoid?: string[] | null
          topics_comfortable?: string[] | null
          topics_lived_experience?: string[] | null
          updated_at?: string | null
          user_id?: string
          username?: string | null
          verified_agreements?: boolean | null
        }
        Relationships: []
      }
      memory_shelf: {
        Row: {
          content: string
          created_at: string
          id: string
          label: string | null
          source_entry_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          label?: string | null
          source_entry_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          label?: string | null
          source_entry_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memory_shelf_source_entry_id_fkey"
            columns: ["source_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          flagged: boolean | null
          id: string
          sender_id: string | null
          sent_at: string | null
          session_id: string | null
        }
        Insert: {
          content: string
          flagged?: boolean | null
          id?: string
          sender_id?: string | null
          sent_at?: string | null
          session_id?: string | null
        }
        Update: {
          content?: string
          flagged?: boolean | null
          id?: string
          sender_id?: string | null
          sent_at?: string | null
          session_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      mood_logs: {
        Row: {
          created_at: string
          emotional_weather:
            | Database["public"]["Enums"]["emotional_weather"]
            | null
          id: string
          need_now: string | null
          primary_feeling: string | null
          reason: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          emotional_weather?:
            | Database["public"]["Enums"]["emotional_weather"]
            | null
          id?: string
          need_now?: string | null
          primary_feeling?: string | null
          reason?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          emotional_weather?:
            | Database["public"]["Enums"]["emotional_weather"]
            | null
          id?: string
          need_now?: string | null
          primary_feeling?: string | null
          reason?: string | null
          user_id?: string
        }
        Relationships: []
      }
      philosophy_comments: {
        Row: {
          author_name: string | null
          body: string
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          author_name?: string | null
          body: string
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          author_name?: string | null
          body?: string
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "philosophy_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "philosophy_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      philosophy_posts: {
        Row: {
          author_name: string | null
          body: string | null
          created_at: string
          file_name: string | null
          file_path: string | null
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          author_name?: string | null
          body?: string | null
          created_at?: string
          file_name?: string | null
          file_path?: string | null
          id?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          author_name?: string | null
          body?: string | null
          created_at?: string
          file_name?: string | null
          file_path?: string | null
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string | null
          first_name: string | null
          gender: string | null
          id: string
          languages: string[] | null
          last_name: string | null
          nationality: string | null
          preferred_language: string | null
          role: string | null
          theme: string | null
          topics_avoid: string[] | null
          topics_comfortable: string[] | null
          topics_lived_experience: string[] | null
          username: string | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          first_name?: string | null
          gender?: string | null
          id: string
          languages?: string[] | null
          last_name?: string | null
          nationality?: string | null
          preferred_language?: string | null
          role?: string | null
          theme?: string | null
          topics_avoid?: string[] | null
          topics_comfortable?: string[] | null
          topics_lived_experience?: string[] | null
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          first_name?: string | null
          gender?: string | null
          id?: string
          languages?: string[] | null
          last_name?: string | null
          nationality?: string | null
          preferred_language?: string | null
          role?: string | null
          theme?: string | null
          topics_avoid?: string[] | null
          topics_comfortable?: string[] | null
          topics_lived_experience?: string[] | null
          username?: string | null
        }
        Relationships: []
      }
      referral_codes: {
        Row: {
          code: string
          created_at: string
          display_name: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          code: string
          created_at?: string
          display_name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          display_name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          code: string
          created_at: string
          id: string
          referred_user_id: string
          referrer_user_id: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          referred_user_id: string
          referrer_user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          referred_user_id?: string
          referrer_user_id?: string
        }
        Relationships: []
      }
      seeker_profiles: {
        Row: {
          chat_bg_intensity: number | null
          chat_bg_url: string | null
          created_at: string | null
          email: string | null
          id: string
          preferred_language: string | null
          theme: string | null
          user_id: string
          username: string | null
        }
        Insert: {
          chat_bg_intensity?: number | null
          chat_bg_url?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          preferred_language?: string | null
          theme?: string | null
          user_id: string
          username?: string | null
        }
        Update: {
          chat_bg_intensity?: number | null
          chat_bg_url?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          preferred_language?: string | null
          theme?: string | null
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      session_ratings: {
        Row: {
          created_at: string
          feedback: string | null
          id: string
          rating: number | null
          session_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          feedback?: string | null
          id?: string
          rating?: number | null
          session_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          feedback?: string | null
          id?: string
          rating?: number | null
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_ratings_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          created_at: string | null
          ended_at: string | null
          extend_votes: string[]
          extensions_used: number
          flag_reason: string | null
          flagged: boolean | null
          id: string
          listener_id: string | null
          requested_language: string | null
          seeker_feedback: string | null
          seeker_id: string | null
          seeker_rating: number | null
          status: string | null
          timer_end_at: string | null
          topic_snippet: string | null
          topics: string[] | null
        }
        Insert: {
          created_at?: string | null
          ended_at?: string | null
          extend_votes?: string[]
          extensions_used?: number
          flag_reason?: string | null
          flagged?: boolean | null
          id?: string
          listener_id?: string | null
          requested_language?: string | null
          seeker_feedback?: string | null
          seeker_id?: string | null
          seeker_rating?: number | null
          status?: string | null
          timer_end_at?: string | null
          topic_snippet?: string | null
          topics?: string[] | null
        }
        Update: {
          created_at?: string | null
          ended_at?: string | null
          extend_votes?: string[]
          extensions_used?: number
          flag_reason?: string | null
          flagged?: boolean | null
          id?: string
          listener_id?: string | null
          requested_language?: string | null
          seeker_feedback?: string | null
          seeker_id?: string | null
          seeker_rating?: number | null
          status?: string | null
          timer_end_at?: string | null
          topic_snippet?: string | null
          topics?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "sessions_listener_id_fkey"
            columns: ["listener_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_seeker_id_fkey"
            columns: ["seeker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      simulation_sessions: {
        Row: {
          completed_at: string | null
          evaluation: Json | null
          id: string
          passed: boolean | null
          responses: Json | null
          retries_used: number | null
          scenario: Json | null
          started_at: string | null
          user_id: string | null
        }
        Insert: {
          completed_at?: string | null
          evaluation?: Json | null
          id?: string
          passed?: boolean | null
          responses?: Json | null
          retries_used?: number | null
          scenario?: Json | null
          started_at?: string | null
          user_id?: string | null
        }
        Update: {
          completed_at?: string | null
          evaluation?: Json | null
          id?: string
          passed?: boolean | null
          responses?: Json | null
          retries_used?: number | null
          scenario?: Json | null
          started_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "simulation_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      username_registry: {
        Row: {
          created_at: string
          owner_table: string
          user_id: string
          username: string
        }
        Insert: {
          created_at?: string
          owner_table: string
          user_id: string
          username: string
        }
        Update: {
          created_at?: string
          owner_table?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
    }
    Views: {
      thank_you_wall: {
        Row: {
          display_name: string | null
          first_referral_at: string | null
          id: string | null
          latest_referral_at: string | null
          referral_count: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      accept_chat_request: { Args: { request_id: string }; Returns: string }
      check_username_available: {
        Args: { desired_username: string }
        Returns: boolean
      }
      claim_referral: { Args: { _code: string }; Returns: boolean }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      get_thank_you_wall: {
        Args: never
        Returns: {
          display_name: string
          first_referral_at: string
          id: string
          latest_referral_at: string
          referral_count: number
        }[]
      }
      is_moderator: { Args: { _user_id: string }; Returns: boolean }
      is_platform_member: { Args: { _user_id: string }; Returns: boolean }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      resolve_referral_code: { Args: { _code: string }; Returns: string }
    }
    Enums: {
      counter_type:
        | "days_since"
        | "days_streak"
        | "count_up"
        | "count_down"
        | "since"
        | "times"
      emotional_weather:
        | "sunny"
        | "cloudy"
        | "stormy"
        | "foggy"
        | "calm"
        | "rainy"
        | "windy"
        | "clear"
        | "heavy"
        | "warming_up"
      journal_mode:
        | "free"
        | "guided"
        | "bullet"
        | "unspeakable"
        | "one_sentence"
        | "prompted"
        | "dual_perspective"
      journal_visibility:
        | "private"
        | "shared"
        | "shared_full"
        | "shared_summary"
        | "shared_sentence"
      session_status: "waiting" | "active" | "ended"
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
      counter_type: [
        "days_since",
        "days_streak",
        "count_up",
        "count_down",
        "since",
        "times",
      ],
      emotional_weather: [
        "sunny",
        "cloudy",
        "stormy",
        "foggy",
        "calm",
        "rainy",
        "windy",
        "clear",
        "heavy",
        "warming_up",
      ],
      journal_mode: [
        "free",
        "guided",
        "bullet",
        "unspeakable",
        "one_sentence",
        "prompted",
        "dual_perspective",
      ],
      journal_visibility: [
        "private",
        "shared",
        "shared_full",
        "shared_summary",
        "shared_sentence",
      ],
      session_status: ["waiting", "active", "ended"],
    },
  },
} as const
